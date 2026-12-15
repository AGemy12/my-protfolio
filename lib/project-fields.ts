import { defaultProjects } from "./defaults";

/** Project fields added after the starter content could already have been imported. */
export const LATER_FIELDS = ["screen", "accent"] as const;

/**
 * A project saved before one of these fields existed has no value for it at all (not even "").
 * It takes the value of the starter project with the same slug, so imported projects get their
 * full-page screenshot and card colour without editing each one. Any value saved from the
 * dashboard, an empty one included, always wins.
 */
export function withLaterFields<T extends object>(project: T): T {
  const slug = (project as { slug?: unknown }).slug;
  const starter = defaultProjects.find((p) => p.slug === slug);
  if (!starter) return project;
  const filled: Record<string, unknown> = { ...(project as Record<string, unknown>) };
  for (const key of LATER_FIELDS) {
    if (filled[key] === undefined && starter[key]) filled[key] = starter[key];
  }
  return filled as T;
}
