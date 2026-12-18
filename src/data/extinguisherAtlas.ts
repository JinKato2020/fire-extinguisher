import baseline from '../../content/extinguisher-atlas.json';
import { getContent } from './contentStore';

export type AtlasCallout = { label: string; x: number; y: number; row: number; side: 'left' | 'right' };
export type AtlasPlate = { asset: string; callouts: AtlasCallout[] };
export type AtlasView = { svg: string; text: string; figure?: string; plate?: AtlasPlate };
export type AtlasEntry = {
  id: string; title: string; mechanism: string; feature: string;
  exterior: AtlasView; section: AtlasView; detailFigure?: string;
};
type Catalogue = { schema: 1; entries: AtlasEntry[] };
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
function validView(value: unknown): value is AtlasView {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AtlasView>;
  return typeof v.text === 'string' && !!v.text.trim() && typeof v.svg === 'string'
    && /^<svg[\s>]/.test(v.svg) && v.svg.trimEnd().endsWith('</svg>') && (v.figure === undefined || validFigure(v.figure))
    && (v.plate === undefined || validPlate(v.plate));
}
function validCatalogue(value: unknown): value is Catalogue {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<Catalogue>;
  if (data.schema !== 1 || !Array.isArray(data.entries) || !data.entries.length) return false;
  const ids = new Set<string>();
  return data.entries.every(entry => {
    if (!entry || ![entry.id, entry.title, entry.mechanism, entry.feature].every(v => typeof v === 'string' && v.trim())
      || ids.has(entry.id) || !validView(entry.exterior) || !validView(entry.section)
      || (entry.detailFigure !== undefined && !validFigure(entry.detailFigure))) return false;
    ids.add(entry.id);
    return true;
  });
}

const packaged: unknown = baseline;
if (!validCatalogue(packaged)) throw new Error('Invalid bundled extinguisher atlas');
const defaultEntries = packaged.entries;

export function availableExtinguishers(pro: boolean): AtlasEntry[] {
  const data = getContent(key);
  const entries = validCatalogue(data) ? data.entries : defaultEntries;
  return pro ? entries : entries.slice(0, 2);
}
