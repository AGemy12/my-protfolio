"use client";

import { useEffect, useRef } from "react";
import { SmartImage } from "@/components/smart-image";
import { scrollSeconds } from "@/lib/screen-scroll";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The project on an LCD monitor (bezel, webcam, power light, stand; styles in
 * globals.css under "LCD project screens"). With a full-page screenshot
 * (`project.screen`) the page scrolls from top to bottom while its `.card-hover`
 * card is hovered or focused, as if browsing the site live; on touch screens it
 * plays while the monitor sits mid-screen. Without one, the cover fills the screen.
 */
export function ProjectMonitor({
  project: p,
  alt,
  sizes,
  priority,
  className,
}: {
  project: Pick<Project, "screen" | "cover">;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  const page = p.screen || "";

  // Pace the scroll to the page's length once the screenshot has loaded.
  useEffect(() => {
    const screen = screenRef.current;
    const img = screen?.querySelector("img");
    if (!screen || !img || !page) return;
    const pace = () => {
      if (img.naturalWidth) {
        screen.style.setProperty("--lcd-scroll", `${scrollSeconds(img.naturalHeight / img.naturalWidth)}s`);
      }
    };
    if (img.complete) pace();
    img.addEventListener("load", pace);
    return () => img.removeEventListener("load", pace);
  }, [page]);

  // Touch screens cannot hover: play the page while the monitor crosses the middle of the viewport.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen || !page || !window.matchMedia("(hover: none)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => screen.toggleAttribute("data-live", entry.isIntersecting),
      { rootMargin: "-35% 0px -35% 0px" },
    );
    observer.observe(screen);
    return () => observer.disconnect();
  }, [page]);

  return (
    <div className={cn("lcd", className)}>
      <div className="lcd-bezel">
        <span aria-hidden className="lcd-cam" />
        <div ref={screenRef} className="lcd-screen">
          {page ? (
            <>
              {/* 1440×900 only reserves a screenful until the real (taller) size is known. */}
              <SmartImage
                src={page}
                alt={alt}
                width={1440}
                height={900}
                sizes={sizes}
                priority={priority}
                className="lcd-page"
              />
              <span aria-hidden className="lcd-thumb" />
            </>
          ) : p.cover ? (
            <SmartImage
              src={p.cover}
              alt={alt}
              fill
              sizes={sizes}
              priority={priority}
              className="object-cover object-top transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] backface-hidden card-on:scale-[1.035]"
            />
          ) : (
            <div className="bg-metal absolute inset-0 grid place-items-center">
              <span className="text-5xl font-light text-(--metal-dim) transition-colors duration-500 card-on:text-brand">
                {alt.slice(0, 2)}
              </span>
            </div>
          )}
        </div>
        <div className="lcd-chin">
          <span aria-hidden className="lcd-led" />
        </div>
      </div>
      <div aria-hidden className="lcd-neck" />
      <div aria-hidden className="lcd-foot" />
    </div>
  );
}
