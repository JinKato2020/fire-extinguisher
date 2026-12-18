import baseline from '../../content/extinguisher-atlas.json';
import { getContent } from './contentStore';

export type AtlasCallout = { label: string; x: number; y: number; row: number; side: 'left' | 'right' };
export type AtlasPlate = { asset: string; callouts: AtlasCallout[] };
export type AtlasPart = { role: string; exam: string };
export type AtlasStudy = { clue: string; trap: string; question: string; answer: string };
export type AtlasView = { svg: string; text: string; figure?: string; plate?: AtlasPlate; study?: AtlasStudy };
export type AtlasSpecRow = { label: string; value: string };
export type AtlasSpecExample = { model: string; source: string; rows: AtlasSpecRow[] };
export type AtlasSpecs = {
  agent: string; fires: string;
  standards: AtlasSpecRow[]; limits: AtlasSpecRow[];
  example?: AtlasSpecExample;
};
export type AtlasEntry = {
  id: string; title: string; mechanism: string; feature: string;
  exterior: AtlasView; section: AtlasView; specs?: AtlasSpecs;
};
type Catalogue = { schema: 1; entries: AtlasEntry[]; parts?: Record<string, AtlasPart> };
const key = 'content/extinguisher-atlas.json';
const validFigure = (key: unknown) => typeof key === 'string' && /^[a-zA-Z0-9_-]+$/.test(key);
function validPlate(value: unknown): value is AtlasPlate {
  if (!value || typeof value !== 'object') return false;
  const plate = value as Partial<AtlasPlate>;
  return validFigure(plate.asset) && Array.isArray(plate.callouts) && plate.callouts.length <= 5
    && plate.callouts.every(pin => pin && typeof pin.label === 'string' && !!pin.label.trim()
      && pin.label.length <= 12 && (pin.side === 'left' || pin.side === 'right')
      && [pin.x, pin.y, pin.row].every(n => typeof n === 'number' && n >= 0 && n <= 100));
}
function hasText(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim();
}
function validStudy(value: unknown): value is AtlasStudy {
  if (!value || typeof value !== 'object') return false;
  const study = value as Partial<AtlasStudy>;
  return [study.clue, study.trap, study.question, study.answer].every(hasText);
}
function validParts(value: unknown): value is Record<string, AtlasPart> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([name, part]) => hasText(name)
    && part && hasText(part.role) && hasText(part.exam));
}
function validSpecRows(value: unknown): value is AtlasSpecRow[] {
  return Array.isArray(value) && value.length > 0
    && value.every(row => row && hasText(row.label) && hasText(row.value));
}
function validSpecs(value: unknown): value is AtlasSpecs {
  if (!value || typeof value !== 'object') return false;
  const specs = value as Partial<AtlasSpecs>;
  const example = specs.example;
  return hasText(specs.agent) && hasText(specs.fires)
    && validSpecRows(specs.standards) && validSpecRows(specs.limits)
    && (example === undefined || (example && hasText(example.model)
      && hasText(example.source) && validSpecRows(example.rows)));
}
function validView(value: unknown): value is AtlasView {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AtlasView>;
  return typeof v.text === 'string' && !!v.text.trim() && typeof v.svg === 'string'
    && /^<svg[\s>]/.test(v.svg) && v.svg.trimEnd().endsWith('</svg>') && (v.figure === undefined || validFigure(v.figure))
    && (v.plate === undefined || validPlate(v.plate))
    && (v.study === undefined || validStudy(v.study));
}
function validCatalogue(value: unknown): value is Catalogue {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<Catalogue>;
  if (data.schema !== 1 || !Array.isArray(data.entries) || !data.entries.length
    || (data.parts !== undefined && !validParts(data.parts))) return false;
  const ids = new Set<string>();
  return data.entries.every(entry => {
    if (!entry || ![entry.id, entry.title, entry.mechanism, entry.feature].every(v => typeof v === 'string' && v.trim())
      || ids.has(entry.id) || !validView(entry.exterior) || !validView(entry.section)
      || (entry.specs !== undefined && !validSpecs(entry.specs))) return false;
    ids.add(entry.id);
    return true;
  });
}

const packaged: unknown = baseline;
if (!validCatalogue(packaged)) throw new Error('Invalid bundled extinguisher atlas');
const defaultCatalogue = packaged;

export function getExtinguisherAtlas(pro: boolean) {
  const data = getContent(key);
  const catalogue = validCatalogue(data) ? data : defaultCatalogue;
  return {
    entries: (pro ? catalogue.entries : catalogue.entries.slice(0, 2)).map(entry => (
      entry.specs ? entry : { ...entry, specs: defaultCatalogue.entries.find(item => item.id === entry.id)?.specs }
    )),
    parts: { ...defaultCatalogue.parts, ...catalogue.parts },
  };
}
