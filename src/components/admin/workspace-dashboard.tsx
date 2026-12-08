"use client";

import { useEffect, useState } from "react";
import GlassyDashboard, { type BoardProject, type CalendarEvent, type DashboardStat } from "@/components/ui/glassy-dashboard";
import { moveProject } from "@/app/admin/(crm)/projects/actions";

const settings = { workspaceName: "SEKWATICODE", panelFrost: 12 };

/** Follows the site's theme (a dark/light class or data-theme on <html>), else the OS setting. */
function useWorkspaceTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const preferred = matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      if (html.classList.contains("dark") || html.dataset.theme === "dark") setDark(true);
      else if (html.classList.contains("light") || html.dataset.theme === "light") setDark(false);
      else setDark(preferred.matches);
    };
    const changes = new MutationObserver(update);
    changes.observe(html, { attributes: true, attributeFilter: ["class", "data-theme"] });
    preferred.addEventListener("change", update);
    update();
    return () => {
      changes.disconnect();
      preferred.removeEventListener("change", update);
    };
  }, []);
  return dark;
}

export function WorkspaceDashboard({
  today,
  projects,
  events,
  stats,
  ...overrides
}: Partial<typeof settings> & {
  today: string;
  projects: BoardProject[];
  events: CalendarEvent[];
  stats: DashboardStat[];
}) {
  const s = { ...settings, ...overrides };
  const dark = useWorkspaceTheme();
  return (
    <GlassyDashboard
      workspaceName={s.workspaceName}
      panelFrost={s.panelFrost}
      initialTheme={dark ? "dark" : "light"}
      today={today}
      projects={projects}
      events={events}
      stats={stats}
      onMoveProject={moveProject}
    />
  );
}
