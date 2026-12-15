import { describe, expect, it } from "vitest";
import { scrollSeconds, SCREEN_RATIO } from "@/lib/screen-scroll";

describe("scrollSeconds", () => {
  it("takes about a second per screenful below the first", () => {
    // 1440×4500 is five screens of 1440×900: four below the first.
    expect(scrollSeconds(4500 / 1440)).toBe(5);
  });

  it("never rushes a short page or drags a very long one", () => {
    expect(scrollSeconds(SCREEN_RATIO)).toBe(2);
    expect(scrollSeconds(0.3)).toBe(2);
    expect(scrollSeconds(40)).toBe(12);
  });

  it("falls back to the shortest time for an unknown size", () => {
    expect(scrollSeconds(0)).toBe(2);
    expect(scrollSeconds(Number.NaN)).toBe(2);
    expect(scrollSeconds(Infinity)).toBe(2);
  });
});
