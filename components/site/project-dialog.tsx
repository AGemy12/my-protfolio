"use client";

import type { MouseEvent, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { XIcon } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Project } from "@/lib/types";
import { ProjectDetails } from "./project-details";

export const projectPath = (slug: string) => `/projects/${slug}`;

/**
 * Whether the open dialog put its own entry in the history, so closing it goes Back.
 * Shared by every instance: the link that opened a dialog may not be the instance
 * that renders it (see `dialog` below), and only one dialog is open at a time.
 */
let openedHere = false;

/**
 * A real link to the project's page (`/projects/<slug>`) that, on a plain click,
 * opens the details in a dialog instead and puts that same URL in the address bar.
 * Refreshing or sharing then lands on the full page, Back closes the dialog, and
 * Ctrl/Cmd/middle-click still open the page in a new tab. `children` is the link text.
 *
 * A project linked more than once (the home page's story links each project from its
 * chapter and from the window) renders one instance with the dialog and the others
 * with `dialog={false}`; with `trigger={false}` an instance is the dialog alone.
 */
export function ProjectDialog({
  project: p,
  className,
  children,
  trigger = true,
  dialog = true,
  tabIndex,
  hidden,
}: {
  project: Project;
  className?: string;
  children?: ReactNode;
  /** Render the link. */
  trigger?: boolean;
  /** Render the dialog. Exactly one instance per project should. */
  dialog?: boolean;
  tabIndex?: number;
  /** Hide the link from assistive technology (a visual repeat of another one). */
  hidden?: boolean;
}) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const pathname = usePathname();
  const href = projectPath(p.slug);
  const open = pathname === href;

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openedHere = true;
    window.history.pushState(null, "", `/${locale}${href}`);
  };

  const onOpenChange = (next: boolean) => {
    if (next || !open) return;
    if (openedHere) {
      openedHere = false;
      window.history.back();
    } else {
      // Opened from an old `/projects#slug` link: there is no entry of ours to go back to.
      window.history.replaceState(null, "", `/${locale}/projects`);
    }
  };

  return (
    <>
      {trigger && (
        <Link
          href={href}
          onClick={onClick}
          className={className}
          scroll={false}
          tabIndex={tabIndex}
          aria-hidden={hidden || undefined}
        >
          {children}
        </Link>
      )}
      {dialog && (
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent
            showCloseButton={false}
            className="max-h-[92dvh] gap-0 overflow-hidden overflow-y-auto overscroll-contain rounded-2xl p-0 sm:max-w-4xl"
          >
            <ProjectDetails
              project={p}
              variant="dialog"
              coverAction={
                <DialogClose asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={t("close")}
                    className="absolute end-4 top-4 rounded-full bg-background/80 shadow-sm backdrop-blur hover:bg-background"
                  >
                    <XIcon />
                  </Button>
                </DialogClose>
              }
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
