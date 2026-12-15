// Client-safe description of every editable collection. The dashboard builds
// its list and form screens from this, so adding a field means adding one line here
// (plus the model / zod schema).
import { EXPERIENCE_TYPES, SKILL_CATEGORIES, tr, type L } from "./types";

export const RESOURCE_KEYS = ["projects", "categories", "experience", "skills", "services"] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

/** A choice for a "ref" field: the referenced item's slug and its name. */
export type RefOption = { value: string; label: L };
export type RefOptions = Partial<Record<ResourceKey, RefOption[]>>;

export type Field =
  | {
      name: string;
      type: "text" | "url" | "number";
      required?: boolean;
      half?: boolean;
      /** Disables the field while this switch is on (e.g. "end" while "current"). */
      disabledWhen?: string;
      placeholder?: string;
    }
  /** `prefix` is shown as a hint, e.g. "/projects/" → "/projects/my-project". */
  | { name: string; type: "slug"; from: string; prefix?: string }
  | { name: string; type: "ltext" | "llist"; required?: boolean }
  | { name: string; type: "ltextarea"; rows?: number }
  | { name: string; type: "select"; options: readonly string[]; optionsKey: string; half?: boolean }
  /** A choice among the items of another collection (stored by slug), e.g. a project's category. */
  | { name: string; type: "ref"; ref: ResourceKey; half?: boolean }
  | { name: string; type: "switch" }
  /** `hint` shows the `fields.<name>Hint` text under the label. */
  | { name: string; type: "image"; hint?: boolean }
  | { name: string; type: "images" }
  /** A #rrggbb colour; `hint` as for "image". */
  | { name: string; type: "color"; hint?: boolean }
  | { name: string; type: "tags" }
  | { name: string; type: "skillIcon" | "serviceIcon"; half?: boolean };

type Item = Record<string, unknown> & { _id: string };

export type ResourceConfig = {
  key: ResourceKey;
  fields: Field[];
  empty: Record<string, unknown>;
  title: (item: Item, locale: string) => string;
  subtitle: (item: Item, locale: string) => string;
  thumb?: (item: Item) => string;
  icon?: (item: Item) => string;
  featurable?: boolean;
};

const l = (): L => ({ en: "", ar: "" });

export const resources: Record<ResourceKey, ResourceConfig> = {
  projects: {
    key: "projects",
    featurable: true,
    fields: [
      { name: "title", type: "ltext", required: true },
      { name: "slug", type: "slug", from: "title", prefix: "/projects/" },
      { name: "summary", type: "ltextarea", rows: 2 },
      { name: "description", type: "ltextarea", rows: 8 },
      { name: "role", type: "ltext" },
      { name: "cover", type: "image" },
      { name: "screen", type: "image", hint: true },
      { name: "accent", type: "color", hint: true },
      { name: "gallery", type: "images" },
      { name: "tech", type: "tags" },
      { name: "category", type: "ref", ref: "categories", half: true },
      { name: "year", type: "number", half: true },
      { name: "liveUrl", type: "url", half: true },
      { name: "repoUrl", type: "url", half: true },
      { name: "order", type: "number", half: true },
      { name: "featured", type: "switch" },
      { name: "published", type: "switch" },
    ],
    empty: {
      title: l(), slug: "", summary: l(), description: l(), role: l(), cover: "", screen: "", accent: "", gallery: [], tech: [],
      category: "", year: new Date().getFullYear(), liveUrl: "", repoUrl: "", featured: false,
      published: true, order: 0,
    },
    title: (i, loc) => tr(i.title as L, loc),
    subtitle: (i) => [(i.tech as string[])?.slice(0, 4).join(" · "), i.year].filter(Boolean).join(" — "),
    thumb: (i) => i.cover as string,
  },
  categories: {
    key: "categories",
    fields: [
      { name: "name", type: "ltext", required: true },
      { name: "slug", type: "slug", from: "name" },
      { name: "order", type: "number", half: true },
      { name: "published", type: "switch" },
    ],
    empty: { name: l(), slug: "", published: true, order: 0 },
    title: (i, loc) => tr(i.name as L, loc),
    subtitle: (i) => i.slug as string,
  },
  experience: {
    key: "experience",
    fields: [
      { name: "company", type: "text", required: true, half: true },
      { name: "companyUrl", type: "url", half: true },
      { name: "role", type: "ltext", required: true },
      { name: "location", type: "ltext" },
      { name: "type", type: "select", options: EXPERIENCE_TYPES, optionsKey: "experienceTypes", half: true },
      { name: "order", type: "number", half: true },
      { name: "start", type: "text", half: true, placeholder: "2022" },
      { name: "end", type: "text", half: true, placeholder: "2024", disabledWhen: "current" },
      { name: "current", type: "switch" },
      { name: "highlights", type: "llist" },
      { name: "published", type: "switch" },
    ],
    empty: {
      company: "", companyUrl: "", role: l(), location: l(), type: "work", start: "", end: "", current: false,
      highlights: { en: [], ar: [] }, published: true, order: 0,
    },
    title: (i, loc) => `${tr(i.role as L, loc)} — ${i.company}`,
    subtitle: (i) => `${i.start || ""} → ${i.current ? "…" : i.end || ""}`,
  },
  skills: {
    key: "skills",
    fields: [
      { name: "name", type: "text", required: true, half: true },
      { name: "icon", type: "skillIcon", half: true },
      { name: "category", type: "select", options: SKILL_CATEGORIES, optionsKey: "skillCategories", half: true },
      { name: "order", type: "number", half: true },
      { name: "published", type: "switch" },
    ],
    empty: { name: "", icon: "", category: "frontend", published: true, order: 0 },
    title: (i) => i.name as string,
    subtitle: (i) => i.category as string,
    icon: (i) => i.icon as string,
  },
  services: {
    key: "services",
    fields: [
      { name: "title", type: "ltext", required: true },
      { name: "description", type: "ltextarea", rows: 3 },
      { name: "icon", type: "serviceIcon", half: true },
      { name: "order", type: "number", half: true },
      { name: "published", type: "switch" },
    ],
    empty: { title: l(), description: l(), icon: "layers", published: true, order: 0 },
    title: (i, loc) => tr(i.title as L, loc),
    subtitle: (i, loc) => tr(i.description as L, loc).slice(0, 90),
  },
};

export function isResourceKey(value: string): value is ResourceKey {
  return (RESOURCE_KEYS as readonly string[]).includes(value);
}
