import { describe, expect, it } from "vitest";
import { withLaterFields } from "@/lib/project-fields";
import { stageStyle } from "@/lib/stage";
import { defaultProjects } from "@/lib/defaults";

const starter = defaultProjects.find((p) => p.screen && p.accent)!;

describe("withLaterFields", () => {
  it("gives a project saved before the fields existed the starter project's values", () => {
    const filled = withLaterFields({ slug: starter.slug, title: "Saved earlier" });
    expect(filled).toMatchObject({ screen: starter.screen, accent: starter.accent, title: "Saved earlier" });
  });

  it("keeps values saved from the dashboard, empty ones included", () => {
    const saved = { slug: starter.slug, screen: "", accent: "#123456" };
    expect(withLaterFields(saved)).toEqual(saved);
  });

  it("leaves projects that are not in the starter content alone", () => {
    const own = { slug: "my-own-project" };
    expect(withLaterFields(own)).toEqual(own);
  });
});

describe("stageStyle", () => {
  it("tints the stage with a #rrggbb colour", () => {
    expect(stageStyle("#7a1f33")).toEqual({ "--stage-color": "#7a1f33" });
  });

  it("ignores anything else, so the site's orange stays", () => {
    expect(stageStyle("")).toBeUndefined();
    expect(stageStyle(undefined)).toBeUndefined();
    expect(stageStyle("red; background: url(x)")).toBeUndefined();
  });
});
