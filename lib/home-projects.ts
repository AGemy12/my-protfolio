type Pickable = { featured: boolean; year: number };

/** The wide lead card plus four under it. */
export const HOME_PROJECTS_MAX = 5;

/**
 * The projects on the home page, lead first.
 *
 * The starred ("Featured on home page") projects, in dashboard order, are the ones shown;
 * the first of them is the wide lead card. Without any starred project, the first one in
 * dashboard order leads and the newest others fill the rest, so the section is never empty.
 *
 * `projects` must already be in dashboard order (as `getProjects()` returns them).
 */
export function pickHomeProjects<T extends Pickable>(projects: T[], max = HOME_PROJECTS_MAX): T[] {
  if (projects.length === 0 || max <= 0) return [];
  const starred = projects.filter((p) => p.featured);
  if (starred.length > 0) return starred.slice(0, max);
  const [lead, ...others] = projects;
  const newest = [...others].sort((a, b) => (b.year || 0) - (a.year || 0));
  return [lead, ...newest.slice(0, max - 1)];
}
