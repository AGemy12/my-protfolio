import type { CSSProperties } from "react";
import { SmartImage } from "@/components/smart-image";
import { cn } from "@/lib/utils";

/**
 * A site's full-page screenshot shown through a window (the box itself). The
 * page follows `--p`, set on the box or any ancestor: 0 shows its top, 1 its
 * bottom, so a caller can tie it to the reader's scroll. Styles: `.page-view` in globals.css.
 */
export function PageView({
  src,
  alt,
  sizes,
  priority,
  className,
  style,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={cn("page-view", className)} style={style}>
      {/* 1440×900 only reserves a screenful until the real (taller) size is known. */}
      <SmartImage src={src} alt={alt} width={1440} height={900} sizes={sizes} priority={priority} />
    </div>
  );
}

/** "www.zeinaze.com/ar" → "zeinaze.com", for the address pill of a browser window. */
export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
