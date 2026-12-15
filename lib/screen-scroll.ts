/** Height ÷ width of the LCD cards' screen (16:10). */
export const SCREEN_RATIO = 10 / 16;

/**
 * How long, in seconds, the LCD card takes to scroll a full-page screenshot that is
 * `ratio` times as tall as it is wide: about a second per screenful below the first,
 * a calm browsing pace, kept between 2 and 12 seconds.
 */
export function scrollSeconds(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 0) return 2;
  const below = Math.max(0, ratio / SCREEN_RATIO - 1);
  return Math.round(Math.min(12, Math.max(2, 1 + below)) * 10) / 10;
}
