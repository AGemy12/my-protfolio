"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { SmartImage } from "@/components/smart-image";
import { tr, type Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PageView, hostOf } from "./page-view";
import { ProjectDialog } from "./project-dialog";

/** Two digits, as the chapters and the window count: 1 → "01". */
const two = (n: number) => String(n).padStart(2, "0");

/**
 * The projects as a story: one browser window stays in view while the projects
 * pass beside it as chapters. Reading a chapter scrolls that site inside the
 * window in step with the page, and the glow behind the window takes the
 * project's colour. On phones the window rides along at the top.
 *
 * The chapter's link opens the project dialog; so does the window, for the
 * chapter being read.
 */
export function ProjectStory({
  projects,
  locale,
  labels,
}: {
  projects: Project[];
  locale: string;
  labels: { details: string; live: string };
}) {
  const [active, setActive] = useState(0);
  const windowRef = useRef<HTMLDivElement>(null);
  const chapters = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.55;
      let current = 0;
      chapters.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        // 0 when the chapter's top reaches the reading line, 1 when its bottom does.
        const p = Math.min(1, Math.max(0, (line - r.top) / r.height));
        windowRef.current?.style.setProperty(`--p${i}`, p.toFixed(4));
        if (r.top <= line) current = i;
      });
      setActive((prev) => (prev === current ? prev : current));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const current = projects[active];
  if (!current) return null;
  const color = (p: Project) => p.accent || "var(--brand)";

  return (
    <div className="grid gap-x-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* The window: first on phones (riding along at the top, over the chapters), beside them on wide screens. */}
      <div className="sticky top-20 z-10 self-start py-4 max-lg:bg-background max-lg:after:pointer-events-none max-lg:after:absolute max-lg:after:inset-x-0 max-lg:after:top-full max-lg:after:h-10 max-lg:after:bg-linear-to-b max-lg:after:from-background lg:top-[calc(50vh-15rem)] lg:order-2 lg:py-0">
        <div className="relative">
          <div
            aria-hidden
            className="absolute -inset-4 -z-10 rounded-full opacity-50 blur-3xl transition-[background-color] duration-1000 max-lg:hidden xl:-inset-10 dark:opacity-35"
            style={{ backgroundColor: `color-mix(in oklab, ${color(current)} 45%, transparent)` }}
          />
          <ProjectDialog
            project={current}
            dialog={false}
            tabIndex={-1}
            hidden
            className="block overflow-hidden rounded-2xl bg-neutral-900 shadow-[0_12px_24px_-16px_rgb(0_0_0/0.45)] ring-1 ring-black/10 lg:shadow-[0_50px_100px_-40px_rgb(0_0_0/0.55)] dark:ring-white/10"
          >
            <div ref={windowRef}>
              <div className="relative flex items-center gap-1.5 px-4 py-3" dir="ltr">
                <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                <span className="size-2.5 rounded-full bg-[#febc2e]" />
                <span className="size-2.5 rounded-full bg-[#28c840]" />
                <span className="mx-auto truncate rounded-full bg-white/10 px-4 py-1 font-mono text-[11px] text-white/65">
                  {hostOf(current.liveUrl) || tr(current.title, locale)}
                </span>
                <span className="font-mono text-[11px] text-white/40 tabular-nums">
                  {two(active + 1)}/{two(projects.length)}
                </span>
                {/* How far down the current site the reader is. */}
                <span
                  className="absolute inset-x-0 bottom-0 h-px origin-left transition-[background-color] duration-700"
                  style={{ scale: `var(--p${active}, 0) 1`, backgroundColor: color(current) }}
                />
              </div>
              <div className="relative aspect-[16/10] bg-neutral-800">
                {projects.map((p, i) => {
                  const shown = cn(
                    "absolute inset-0 transition-[opacity,scale] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    active === i ? "scale-100 opacity-100" : "scale-[1.03] opacity-0",
                  );
                  if (p.screen)
                    return (
                      <PageView
                        key={p._id}
                        src={p.screen}
                        alt=""
                        sizes="(min-width: 1024px) 640px, 100vw"
                        style={{ "--p": `var(--p${i}, 0)` } as CSSProperties}
                        className={shown}
                      />
                    );
                  return (
                    <span key={p._id} className={cn(shown, "grid place-items-center")}>
                      {p.cover ? (
                        <SmartImage
                          src={p.cover}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 640px, 100vw"
                          className="object-cover object-top"
                        />
                      ) : (
                        <span className="px-6 text-center text-2xl font-semibold text-white/80">{tr(p.title, locale)}</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </ProjectDialog>
        </div>
      </div>

      <div className="lg:order-1">
        {projects.map((p, i) => (
          <article
            key={p._id}
            ref={(el) => {
              chapters.current[i] = el;
            }}
            className={cn(
              "flex min-h-[65vh] flex-col justify-center py-12 transition-opacity duration-700 lg:min-h-[80vh]",
              active === i ? "opacity-100" : "opacity-35",
            )}
          >
            <span className="font-mono text-sm tabular-nums" style={{ color: color(p) }}>
              {two(i + 1)} — {tr(p.categoryName, locale)}
            </span>
            <h3 className="mt-4 text-3xl leading-tight font-semibold text-balance sm:text-4xl rtl:leading-snug">
              {tr(p.title, locale)}
            </h3>
            <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-pretty text-muted-foreground">
              {tr(p.summary, locale)}
            </p>
            {p.tech.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-1.5" dir="ltr">
                {p.tech.slice(0, 5).map((t) => (
                  <li key={t} className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium">
              <ProjectDialog
                project={p}
                className="inline-flex items-center gap-2 border-b border-foreground/30 pb-1 text-heading transition-colors hover:border-brand hover:text-brand focus-visible:border-brand focus-visible:text-brand"
              >
                {labels.details}
                <span className="sr-only">: {tr(p.title, locale)}</span>
                <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
              </ProjectDialog>
              {p.liveUrl && (
                <a
                  href={p.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-heading"
                >
                  {labels.live}
                  <span className="sr-only">: {tr(p.title, locale)}</span>
                  <ArrowUpRight aria-hidden className="size-3.5 rtl:-scale-x-100" />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
