import type { CSSProperties } from "react";

const HEX = /^#[0-9a-f]{6}$/i;

/** Inline style that tints a `.lcd-stage` card with the project's colour, when it is a valid #rrggbb. */
export function stageStyle(accent?: string): CSSProperties | undefined {
  return accent && HEX.test(accent) ? ({ "--stage-color": accent } as CSSProperties) : undefined;
}
