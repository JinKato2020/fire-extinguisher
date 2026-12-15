export type LaunchPolicy = { schema: 1; campaignId: string; enrollmentOpen: boolean };
export type LaunchGrant = { schema: 1; campaignId: string; grantedAt: string };

const EXISTING_INSTALL_CUTOFF = Date.parse('2026-12-15T19:51:00+09:00');

export function grantExistingInstallAccess(installedAt: number, now: number): LaunchGrant | null {
  if (!Number.isFinite(installedAt) || installedAt <= 0) throw new Error('Installation date unavailable');
  if (installedAt >= EXISTING_INSTALL_CUTOFF) return null;
  return { schema: 1, campaignId: 'existing-install-2026-12', grantedAt: new Date(now).toISOString() };
}

export function parseLaunchPolicy(value: unknown): LaunchPolicy | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Partial<LaunchPolicy>;
  return p.schema === 1 && typeof p.campaignId === 'string' && p.campaignId.length > 0
    && typeof p.enrollmentOpen === 'boolean' ? p as LaunchPolicy : null;
}
export function parseLaunchGrant(value: unknown): LaunchGrant | null {
  if (!value || typeof value !== 'object') return null;
  const g = value as Partial<LaunchGrant>;
  return g.schema === 1 && typeof g.campaignId === 'string' && g.campaignId.length > 0
    && typeof g.grantedAt === 'string' && Number.isFinite(Date.parse(g.grantedAt)) ? g as LaunchGrant : null;
}
export function enrollLaunchAccess(existing: LaunchGrant | null, freshPolicy: LaunchPolicy | null, now: number): LaunchGrant | null {
  // Closing enrollment must never revoke an already stored grant.
  if (existing) return existing;
  if (!freshPolicy?.enrollmentOpen) return null;
  return { schema: 1, campaignId: freshPolicy.campaignId, grantedAt: new Date(now).toISOString() };
}
