import { ArrowUpRight, Lock } from "lucide-react";
import { stageStyle } from "@/lib/stage";
import { tr, type Project } from "@/lib/types";
import { ProjectDialog } from "./project-dialog";
import { ProjectMonitor } from "./project-monitor";

/**
 * Project tile: a stage tinted with the project's colour, holding the site on an
 * LCD monitor turned in 3D. When the tile is on, the monitor swings round to
 * face the viewer and the page inside scrolls (see ProjectMonitor and the
 * "Project stages" styles in globals.css). Then the title, summary and stack.
 * The whole tile opens the project dialog.
 */
export function ProjectCard({
  project: p,
  locale,
  labels,
  priority,
  sizes = "(min-width: 1152px) 280px, (min-width: 1024px) 25vw, (min-width: 640px) 40vw, 80vw",
}: {
  project: Project;
  locale: string;
  labels: { category: string; private: string };
  priority?: boolean;
  /** The monitor's screen width, for the screenshot's srcset. */
  sizes?: string;
}) {
  const title = tr(p.title, locale);
  const tech = p.tech.slice(0, 4);
  const extra = p.tech.length - tech.length;
  const isPrivate = !p.liveUrl && !p.repoUrl;

  return (
    <article className="card-hover lcd-stage relative flex h-full flex-col" style={stageStyle(p.accent)}>
      <div className="lcd-scene px-[11%] pt-[10%]">
        <ProjectMonitor project={p} alt={title} priority={priority} sizes={sizes} />
      </div>

      <div className="flex flex-1 flex-col px-6 pt-5 pb-6 sm:px-7 sm:pb-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-lg leading-snug font-semibold tracking-tight text-balance">
              <ProjectDialog
                project={p}
                className="cursor-pointer text-start after:absolute after:inset-0 after:rounded-[1.75rem] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
              >
                {title}
              </ProjectDialog>
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {labels.category}
              {p.year ? <span className="tabular-nums"> · {p.year}</span> : null}
            </p>
          </div>
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground/10 bg-card/70 text-muted-foreground transition-colors duration-300 card-on:border-transparent card-on:bg-(--stage-color) card-on:text-white">
            <ArrowUpRight className="size-4 rtl:-scale-x-100" />
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          {tr(p.summary, locale)}
        </p>

        <div className="mt-auto pt-5">
          <ul className="flex flex-wrap items-center gap-1.5" dir="ltr">
            {tech.map((t) => (
              <li
                key={t}
                className="rounded-full border border-foreground/10 bg-card/70 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground"
              >
                {t}
              </li>
            ))}
            {extra > 0 && <li className="px-1 font-mono text-[11px] text-muted-foreground/70">+{extra}</li>}
            {isPrivate && (
              <li className="ms-auto flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-medium text-brand">
                <Lock className="size-3" />
                {labels.private}
              </li>
            )}
          </ul>
        </div>
      </div>
    </article>
  );
}
