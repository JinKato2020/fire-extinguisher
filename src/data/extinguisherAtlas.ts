import baseline from '../../content/extinguisher-atlas.json';
import { getContent } from './contentStore';

export type AtlasView = { svg: string; text: string; figure?: string };
export type AtlasEntry = {
  id: string; title: string; mechanism: string; feature: string;
  exterior: AtlasView; section: AtlasView; detailFigure?: string;
};
type Catalogue = { schema: 1; entries: AtlasEntry[] };
const key = 'content/extinguisher-atlas.json';
const validFigure = (key: unknown) => typeof key === 'string' && /^[a-zA-Z0-9_-]+$/.test(key);
function validView(value: unknown): value is AtlasView {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AtlasView>;
  return typeof v.text === 'string' && !!v.text.trim() && typeof v.svg === 'string'
    && /^<svg[\s>]/.test(v.svg) && v.svg.trimEnd().endsWith('</svg>') && (v.figure === undefined || validFigure(v.figure));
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

export function availableExtinguishers(pro: boolean): AtlasEntry[] {
  const data = getContent(key);
  const entries = validCatalogue(data) ? data.entries : baseline.entries;
  return pro ? entries : entries.slice(0, 2);
}
