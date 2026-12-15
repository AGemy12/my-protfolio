"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { del } from "@vercel/blob";
import { connectDB } from "../db";
import { requireAdmin } from "../auth";
import {
  CategoryModel,
  ContactFormModel,
  ExperienceModel,
  MessageModel,
  ProjectModel,
  ServiceModel,
  SettingsModel,
  SiteTextModel,
  SkillModel,
} from "../models";
import { flattenTexts } from "../site-texts";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import {
  categorySchema,
  siteTextsSchema,
  contactFormSchema,
  experienceSchema,
  projectSchema,
  serviceSchema,
  settingsSchema,
  skillSchema,
} from "../schemas";
import {
  defaultCategories,
  defaultExperience,
  defaultProjects,
  defaultServices,
  defaultSettings,
  defaultSkills,
} from "../defaults";
import type { ResourceKey } from "../resources";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string; issues?: string[] };

const registry = {
  projects: { model: ProjectModel, schema: projectSchema },
  categories: { model: CategoryModel, schema: categorySchema },
  experience: { model: ExperienceModel, schema: experienceSchema },
  skills: { model: SkillModel, schema: skillSchema },
  services: { model: ServiceModel, schema: serviceSchema },
} as const;

const BLOB_URL = /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//;

/**
 * Deletes these Blob files unless saved content still uses them (the same image
 * can be picked from the media library for more than one item).
 */
async function deleteUnusedBlobs(urls: unknown[]) {
  const candidates = [...new Set(urls)].filter((u): u is string => typeof u === "string" && BLOB_URL.test(u));
  if (!candidates.length || !process.env.BLOB_READ_WRITE_TOKEN) return;
  await connectDB();
  const models = [SettingsModel, ...Object.values(registry).map((r) => r.model)];
  const inUse = JSON.stringify(await Promise.all(models.map((m) => m.find().lean())));
  const unused = candidates.filter((url) => !inUse.includes(url));
  if (unused.length) await del(unused);
}

/** Content changed → regenerate every statically rendered page (both locales). */
function refresh() {
  revalidatePath("/", "layout");
}

function fail(error: unknown): ActionResult {
  if ((error as { code?: number }).code === 11000) return { ok: false, error: "slugTaken" };
  console.error("[content action]", error);
  return { ok: false, error: (error as Error).message === "Unauthorized" ? "unauthorized" : "server" };
}

export async function saveItem(resource: ResourceKey, id: string | null, data: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const { model, schema } = registry[resource];
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        error: "validation",
        issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      };
    }
    await connectDB();
    let savedId = id;
    if (id) {
      // Returns the document as it was before the update.
      const updated = await model.findByIdAndUpdate(id, parsed.data, { runValidators: true });
      if (!updated) return { ok: false, error: "notFound" };
      // Projects point to their category by slug, so a renamed slug moves them along.
      const newSlug = (parsed.data as { slug?: string }).slug;
      if (resource === "categories" && updated.slug !== newSlug) {
        await ProjectModel.updateMany({ category: updated.slug }, { category: newSlug });
      }
    } else {
      const created = await model.create(parsed.data);
      savedId = String(created._id);
    }
    refresh();
    return { ok: true, id: savedId ?? undefined };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteItem(resource: ResourceKey, id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    if (resource === "categories") {
      const category = await CategoryModel.findById(id).lean<{ slug: string }>();
      if (category && (await ProjectModel.exists({ category: category.slug }))) {
        return { ok: false, error: "categoryInUse" };
      }
    }
    const removed = await registry[resource].model.findByIdAndDelete(id).lean<Record<string, unknown>>();
    refresh();
    if (removed && resource === "projects") {
      // Cleans up the project's images after the response, so the list updates right away.
      after(() =>
        deleteUnusedBlobs([removed.cover, removed.screen, ...((removed.gallery as unknown[]) ?? [])]).catch((error) =>
          console.error("[blob cleanup]", error),
        ),
      );
    }
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function toggleItem(
  resource: ResourceKey,
  id: string,
  field: "published" | "featured",
  value: boolean,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    await registry[resource].model.findByIdAndUpdate(id, { [field]: value });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Persists a new order after drag/arrow reordering in a list. */
export async function reorderItems(resource: ResourceKey, ids: string[]): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    await registry[resource].model.bulkWrite(
      ids.map((_id, index) => ({ updateOne: { filter: { _id }, update: { order: index + 1 } } })),
    );
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function saveSettings(data: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = settingsSchema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        error: "validation",
        issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      };
    }
    await connectDB();
    await SettingsModel.findOneAndUpdate({ key: "main" }, { ...parsed.data, key: "main" }, { upsert: true });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Copies the starter content (from the CV) into every collection that is still empty. */
export async function importStarterContent(): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    const pairs = [
      [ProjectModel, defaultProjects],
      [CategoryModel, defaultCategories],
      [ExperienceModel, defaultExperience],
      [SkillModel, defaultSkills],
      [ServiceModel, defaultServices],
    ] as const;
    for (const [model, items] of pairs) {
      if ((await model.estimatedDocumentCount()) === 0) await model.insertMany(items);
    }
    if (!(await SettingsModel.exists({ key: "main" }))) {
      await SettingsModel.create({ ...defaultSettings, key: "main" });
    }
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Saves every changed site text at once (the full set: a text left out goes back to the built-in one). */
export async function saveSiteTexts(data: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = siteTextsSchema({ en: flattenTexts(en), ar: flattenTexts(ar) }).safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        error: "validation",
        issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      };
    }
    await connectDB();
    const items = Object.entries(parsed.data).map(([key, v]) => ({ key, en: v.en, ar: v.ar }));
    await SiteTextModel.findOneAndUpdate({ key: "main" }, { key: "main", items }, { upsert: true });
    // The texts saved under Settings before this page existed were loaded into it, so they now live here.
    await SettingsModel.updateOne({ key: "main" }, { $unset: { texts: 1 } });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function saveContactForm(data: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = contactFormSchema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        error: "validation",
        issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      };
    }
    await connectDB();
    await ContactFormModel.findOneAndUpdate({ key: "main" }, { ...parsed.data, key: "main" }, { upsert: true });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function setMessageRead(id: string, read: boolean): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    await MessageModel.findByIdAndUpdate(id, { read });
    revalidatePath("/[locale]/admin", "layout");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    await MessageModel.findByIdAndDelete(id);
    revalidatePath("/[locale]/admin", "layout");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteBlob(url: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!BLOB_URL.test(url)) {
      return { ok: false, error: "notBlob" };
    }
    await del(url);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
