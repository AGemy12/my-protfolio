import { describe, expect, it } from "vitest";
import { pickHomeProjects } from "@/lib/home-projects";

// Listed in dashboard order, as getProjects() returns them.
const p = (id: string, featured: boolean, year: number) => ({ id, featured, year });

describe("pickHomeProjects", () => {
  it("shows only the starred projects, in dashboard order, the first one leading", () => {
    const projects = [p("a", false, 2026), p("b", true, 2023), p("c", false, 2025), p("d", true, 2024), p("e", true, 2022)];
    expect(pickHomeProjects(projects).map((x) => x.id)).toEqual(["b", "d", "e"]);
  });

  it("ignores the year when projects are starred", () => {
    const projects = [p("old", true, 2020), p("new", true, 2026)];
    expect(pickHomeProjects(projects).map((x) => x.id)).toEqual(["old", "new"]);
  });

  it("keeps at most five", () => {
    const projects = Array.from({ length: 7 }, (_, i) => p(String(i), true, 2020 + i));
    expect(pickHomeProjects(projects).map((x) => x.id)).toEqual(["0", "1", "2", "3", "4"]);
  });

  it("without stars, leads with the first in order and fills with the newest", () => {
    const projects = [p("first", false, 2021), p("a", false, 2023), p("b", false, 2026), p("c", false, 2024)];
    expect(pickHomeProjects(projects, 3).map((x) => x.id)).toEqual(["first", "b", "c"]);
  });

  it("handles an empty list", () => {
    expect(pickHomeProjects([])).toEqual([]);
  });
});
