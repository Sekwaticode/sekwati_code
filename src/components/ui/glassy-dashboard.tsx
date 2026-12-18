"use client";

import "./glassy-dashboard.css";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Database,
  Globe,
  ListTodo,
  Moon,
  Palette,
  Plus,
  Shapes,
  SquareKanban,
  Stamp,
  Sun,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { PROJECT_STATUSES, type ProjectStatus } from "@/lib/portal/types";
import {
  SERVICE_TYPES,
  SERVICES,
  detailList,
  detailText,
  type ProjectDetails,
  type ServiceType,
} from "@/lib/projects/services";

// ---------------------------------------------------------------------------
// Data the dashboard is given
// ---------------------------------------------------------------------------

export type BoardProject = {
  id: string;
  name: string;
  status: ProjectStatus;
  serviceType: ServiceType;
  details: ProjectDetails;
  client: string | null;
  dueDate: string | null; // YYYY-MM-DD
  progress: number; // 0-100, approved milestones
  openTasks: number;
  awaitingClient: boolean;
  changesRequested: boolean;
};

export type CalendarEvent = {
  id: string;
  date: string; // YYYY-MM-DD, South African time
  title: string;
  kind: "deadline" | "milestone" | "task" | "follow_up";
  serviceType: ServiceType | "follow_up";
  context?: string; // project or contact name
  href: string;
};

/** `alert` shows the hint in red (e.g. "3 overdue"). */
export type DashboardStat = { label: string; value: string; hint?: string; href?: string; alert?: boolean };

type Theme = "light" | "dark";

type Props = {
  workspaceName: string;
  /** Backdrop blur of the glass panels, in px. */
  panelFrost?: number;
  initialTheme?: Theme;
  /** Today as YYYY-MM-DD, worked out on the server so both renders agree. */
  today: string;
  projects: BoardProject[];
  events: CalendarEvent[];
  stats: DashboardStat[];
  onMoveProject?: (id: string, status: ProjectStatus) => Promise<{ error?: string }>;
};

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

const SERVICE_ICONS: Record<ServiceType, LucideIcon> = {
  website: Globe,
  stationery: Stamp,
  cms: Database,
  branding: Palette,
  other: Shapes,
};

const COLUMN_ORDER: ProjectStatus[] = ["planning", "in_progress", "review", "on_hold", "completed"];
const COLUMN_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In progress",
  review: "Client review",
  on_hold: "On hold",
  completed: "Completed",
};
const COLUMN_HINTS: Record<ProjectStatus, string> = {
  planning: "Briefs, quotes and discovery",
  in_progress: "Design and build",
  review: "Waiting on client feedback",
  on_hold: "Paused or blocked",
  completed: "Delivered",
};

const EVENT_LABELS: Record<CalendarEvent["kind"], string> = {
  deadline: "Project due",
  milestone: "Milestone",
  task: "Task",
  follow_up: "Follow-up",
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const COMPLETED_SHOWN = 5;

// Dates are plain YYYY-MM-DD strings; do the arithmetic in UTC so time zones can't shift a day.
function isoDate(y: number, m: number, d: number) {
  return new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
}
function formatISO(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-ZA", { ...options, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export default function GlassyDashboard({
  workspaceName,
  panelFrost = 12,
  initialTheme = "light",
  today,
  projects,
  events,
  stats,
  onMoveProject,
}: Props) {
  // A theme picked with the toggle wins over the site/OS preference, and is remembered.
  const [chosenTheme, setChosenTheme] = useState<Theme | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("gd-theme");
    if (saved === "light" || saved === "dark") setChosenTheme(saved);
  }, []);
  const theme = chosenTheme ?? initialTheme;
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setChosenTheme(next);
    localStorage.setItem("gd-theme", next);
  }

  const [service, setService] = useState<ServiceType | "all">("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0 };
    for (const p of projects) {
      if (p.status === "completed") continue;
      c.all++;
      c[p.serviceType] = (c[p.serviceType] ?? 0) + 1;
    }
    return c;
  }, [projects]);

  return (
    <div
      className="gd-app rounded-3xl p-4 tablet:p-6"
      data-theme={theme}
      style={{ "--gd-frost": `${Math.max(0, panelFrost)}px` } as CSSProperties}
    >
      <div className="gd-blob" style={{ width: 380, height: 380, top: -120, left: -80, background: "hsl(299 61% 68%)" }} />
      <div className="gd-blob" style={{ width: 320, height: 320, top: 260, right: -100, background: "#7aa7ff" }} />
      <div className="gd-blob" style={{ width: 300, height: 300, bottom: -120, left: "35%", background: "#ffc46b" }} />

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] gd-brand">
            <span className="h-2 w-2 rounded-full" style={{ background: "var(--gd-brand)" }} />
            {workspaceName}
          </p>
          <h1 className="mt-1 text-2xl font-semibold">Studio dashboard</h1>
          <p className="text-sm gd-muted">{formatISO(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="gd-btn"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <NewProjectMenu />
        </div>
      </header>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <div className="gd-panel h-full rounded-2xl p-3 tablet:p-4">
              <p className="text-xs gd-muted">{s.label}</p>
              <p className="mt-1 text-[clamp(0.95rem,4.6vw,1.25rem)] font-semibold tabular-nums tablet:text-2xl">{s.value}</p>
              {s.hint && <p className={`mt-0.5 text-xs ${s.alert ? "font-medium gd-danger" : "gd-muted"}`}>{s.hint}</p>}
            </div>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="gd-focus block rounded-2xl">
              {body}
            </Link>
          ) : (
            <div key={s.label}>{body}</div>
          );
        })}
      </div>

      {/* Service filter, applies to the board and the calendar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="gd-seg gd-panel max-md:!rounded-3xl" role="group" aria-label="Filter by service">
          {(["all", ...SERVICE_TYPES] as const).map((s) => (
            <button key={s} type="button" aria-pressed={service === s} onClick={() => setService(s)} className="gd-focus">
              {s === "all" ? "All services" : SERVICES[s].label}
              <span className="ml-1 tabular-nums opacity-70">{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <Board projects={projects} service={service} today={today} onMoveProject={onMoveProject} />
      <Calendar events={events} service={service} today={today} />
    </div>
  );
}

function NewProjectMenu() {
  return (
    <details className="relative">
      <summary className="gd-btn gd-btn-primary cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <Plus className="h-4 w-4" /> New project
      </summary>
      <div className="gd-panel-strong absolute left-0 z-20 mt-2 w-52 tablet:w-60 tablet:left-auto tablet:right-0 rounded-xl p-1 shadow-xl">
        {SERVICE_TYPES.map((s) => {
          const Icon = SERVICE_ICONS[s];
          return (
            <Link
              key={s}
              href={`/admin/projects/new?service=${s}`}
              className={`gd-svc-${s} gd-focus flex items-start gap-2 rounded-lg px-3 py-2 text-sm hover:bg-black/5`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0 gd-ink" />
              <span>
                <span className="block font-medium">{SERVICES[s].label}</span>
                <span className="block text-xs gd-muted">{SERVICES[s].description}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </details>
  );
}

// ---------------------------------------------------------------------------
// Kanban board
// ---------------------------------------------------------------------------

function Board({
  projects,
  service,
  today,
  onMoveProject,
}: {
  projects: BoardProject[];
  service: ServiceType | "all";
  today: string;
  onMoveProject?: Props["onMoveProject"];
}) {
  // Local copy so cards move instantly; re-synced when the server sends fresh data.
  const [items, setItems] = useState(projects);
  useEffect(() => setItems(projects), [projects]);
  const [, startTransition] = useTransition();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<ProjectStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAllDone, setShowAllDone] = useState(false);

  function move(id: string, status: ProjectStatus) {
    const before = items.find((p) => p.id === id);
    if (!before || before.status === status) return;
    setError(null);
    setItems((list) => list.map((p) => (p.id === id ? { ...p, status } : p)));
    if (!onMoveProject) return;
    startTransition(async () => {
      const res = await onMoveProject(id, status);
      if (res?.error) {
        setItems((list) => list.map((p) => (p.id === id ? { ...p, status: before.status } : p)));
        setError(`Couldn't move "${before.name}": ${res.error}`);
      }
    });
  }

  const visible = items.filter((p) => service === "all" || p.serviceType === service);

  return (
    <section className="gd-panel mt-4 rounded-2xl p-4" aria-labelledby="gd-board-title">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h2 id="gd-board-title" className="flex items-center gap-2 font-semibold">
          <SquareKanban className="h-4 w-4 gd-brand" /> Project board
        </h2>
        <p className="text-xs gd-muted">Drag a card to another column, or use its &quot;Move to&quot; menu.</p>
      </div>
      {error && (
        <p role="alert" className="mb-3 rounded-lg px-3 py-2 text-sm gd-danger" style={{ background: "color-mix(in srgb, var(--gd-danger) 12%, transparent)" }}>
          {error}
        </p>
      )}

      <div className="gd-scroll -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
        {COLUMN_ORDER.map((status) => {
          const all = visible.filter((p) => p.status === status);
          const shown = status === "completed" && !showAllDone ? all.slice(0, COMPLETED_SHOWN) : all;
          return (
            <div
              key={status}
              data-over={over === status}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(status);
              }}
              onDragLeave={() => setOver((s) => (s === status ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                setDragging(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) move(id, status);
              }}
              className="gd-column flex min-h-[220px] w-[264px] shrink-0 snap-start flex-col rounded-xl p-2 lg:w-auto lg:min-w-[220px] lg:flex-1"
              style={{ background: "color-mix(in srgb, var(--gd-panel) 60%, transparent)" }}
            >
              <header className="mb-2 px-1">
                <h3 className="flex items-center justify-between text-sm font-semibold">
                  {COLUMN_LABELS[status]}
                  <span className="gd-panel-strong rounded-full px-2 text-xs font-medium tabular-nums">{all.length}</span>
                </h3>
                <p className="text-[11px] gd-muted">{COLUMN_HINTS[status]}</p>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {shown.map((p) => (
                  <li key={p.id}>
                    <ProjectCard
                      project={p}
                      today={today}
                      dragging={dragging === p.id}
                      onDragStart={() => setDragging(p.id)}
                      onDragEnd={() => {
                        setDragging(null);
                        setOver(null);
                      }}
                      onMove={(s) => move(p.id, s)}
                    />
                  </li>
                ))}
                {all.length === 0 && (
                  <li className="rounded-lg border border-dashed gd-line p-4 text-center text-xs gd-muted">Drop projects here</li>
                )}
              </ul>
              {status === "completed" && all.length > COMPLETED_SHOWN && (
                <button type="button" onClick={() => setShowAllDone((v) => !v)} className="gd-focus mt-2 rounded-md py-1 text-xs gd-muted hover:underline">
                  {showAllDone ? "Show fewer" : `Show all ${all.length}`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ProjectCard({
  project: p,
  today,
  dragging,
  onDragStart,
  onDragEnd,
  onMove,
}: {
  project: BoardProject;
  today: string;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (status: ProjectStatus) => void;
}) {
  const Icon = SERVICE_ICONS[p.serviceType];
  const overdue = !!p.dueDate && p.dueDate < today && p.status !== "completed";

  return (
    <article
      draggable
      data-dragging={dragging}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", p.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`gd-card gd-svc-${p.serviceType} ${p.serviceType === "stationery" ? "gd-fold" : ""} cursor-grab active:cursor-grabbing`}
    >
      <span aria-hidden className="gd-stripe absolute inset-y-0 left-0 w-1" />
      <div className="p-3 pl-4">
        <div className="flex items-center justify-between gap-2">
          <span className="gd-chip">
            <Icon className="h-3 w-3" /> {SERVICES[p.serviceType].label}
          </span>
          {p.changesRequested ? (
            <span className="flex items-center gap-1 text-[11px] font-medium gd-danger">
              <TriangleAlert className="h-3 w-3" /> Changes
            </span>
          ) : p.awaitingClient ? (
            <span className="text-[11px] font-medium gd-muted">Awaiting client</span>
          ) : null}
        </div>

        <Link href={`/admin/projects/${p.id}`} className="gd-focus mt-2 block text-sm font-semibold leading-snug hover:underline">
          {p.name}
        </Link>
        {p.client && <p className="truncate text-xs gd-muted">{p.client}</p>}

        <ServiceDetails project={p} />

        <div className="mt-3 flex items-center gap-2">
          <div className="gd-progress flex-1" role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Milestones approved">
            <span style={{ width: `${p.progress}%` }} />
          </div>
          <span className="text-[11px] tabular-nums gd-muted">{p.progress}%</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
          <span className={overdue ? "font-semibold gd-danger" : "gd-muted"}>
            {p.dueDate ? `${overdue ? "Overdue · " : "Due "}${formatISO(p.dueDate, { day: "numeric", month: "short" })}` : "No due date"}
          </span>
          {p.openTasks > 0 && (
            <span className="flex items-center gap-1 gd-muted">
              <ListTodo className="h-3 w-3" /> {p.openTasks} open
            </span>
          )}
        </div>

        <select
          aria-label={`Move ${p.name}`}
          value={p.status}
          onChange={(e) => onMove(e.target.value as ProjectStatus)}
          className="gd-select gd-focus mt-2"
        >
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              Move to: {COLUMN_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}

function Chips({ items, max = 3 }: { items: string[]; max?: number }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {items.slice(0, max).map((i) => (
        <span key={i} className="gd-chip">
          {i}
        </span>
      ))}
      {items.length > max && <span className="gd-chip">+{items.length - max}</span>}
    </div>
  );
}

function Meta({ parts }: { parts: (string | null | false)[] }) {
  const shown = parts.filter(Boolean);
  return shown.length ? <p className="mt-1.5 text-xs gd-muted">{shown.join(" · ")}</p> : null;
}

/** The part of the card that differs per service. */
function ServiceDetails({ project: p }: { project: BoardProject }) {
  const d = p.details;
  const n = (key: string, one: string, many: string) => {
    const v = detailText(d, key);
    return v ? `${v} ${v === "1" ? one : many}` : null;
  };
  let body: ReactNode = null;

  switch (p.serviceType) {
    case "website": {
      const domain = detailText(d, "domain");
      body = (
        <>
          <div className="gd-tint mt-2 flex items-center gap-1.5 rounded-md px-2 py-1">
            <span className="flex gap-0.5" aria-hidden>
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff5f57]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#febc2e]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#28c840]" />
            </span>
            <span className="truncate font-mono text-[11px] gd-ink">{domain ?? "domain not set"}</span>
          </div>
          <Meta parts={[n("pages", "page", "pages"), detailText(d, "platform")]} />
          <Chips items={detailList(d, "features")} />
        </>
      );
      break;
    }
    case "stationery": {
      const qty = detailText(d, "quantity");
      body = (
        <>
          <Chips items={detailList(d, "items")} max={4} />
          <Meta parts={[qty && `${qty} printed`, detailText(d, "finish")]} />
        </>
      );
      break;
    }
    case "cms": {
      const platform = detailText(d, "platform");
      body = (
        <>
          {platform && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium gd-ink">
              <Database className="h-3 w-3" /> {platform}
            </p>
          )}
          <Chips items={detailList(d, "content_types")} />
          <Meta parts={[n("editors", "editor", "editors"), detailText(d, "training")]} />
        </>
      );
      break;
    }
    case "branding":
      body = (
        <>
          <Chips items={detailList(d, "deliverables")} max={4} />
          <Meta parts={[n("concepts", "logo concept", "logo concepts")]} />
        </>
      );
      break;
    case "other":
      return null;
  }

  if (Object.keys(d).length === 0) {
    return (
      <Link href={`/admin/projects/${p.id}/edit`} className="gd-focus mt-2 inline-block text-xs gd-ink hover:underline">
        + Add {SERVICES[p.serviceType].label.toLowerCase()} details
      </Link>
    );
  }
  return body;
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

function Calendar({ events, service, today }: { events: CalendarEvent[]; service: ServiceType | "all"; today: string }) {
  const [ty, tm] = today.split("-").map(Number);
  const [month, setMonth] = useState({ y: ty, m: tm - 1 });
  const [selected, setSelected] = useState(today);

  const filtered = useMemo(
    () => events.filter((e) => service === "all" || e.serviceType === service),
    [events, service]
  );
  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of filtered) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [filtered]);

  // Monday-first grid covering the whole month
  const firstWeekday = (new Date(Date.UTC(month.y, month.m, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, i) => isoDate(month.y, month.m, i - firstWeekday + 1));
  const monthPrefix = isoDate(month.y, month.m, 1).slice(0, 7);

  const shift = (delta: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + delta) / 12), m: (((m + delta) % 12) + 12) % 12 }));
  const goToday = () => {
    setMonth({ y: ty, m: tm - 1 });
    setSelected(today);
  };

  const dayEvents = byDate.get(selected) ?? [];
  const upcoming = filtered.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  const overdueCount = filtered.filter((e) => e.date < today).length;

  return (
    <section className="gd-panel mt-4 rounded-2xl p-4" aria-labelledby="gd-cal-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 id="gd-cal-title" className="flex items-center gap-2 font-semibold">
          <CalendarDays className="h-4 w-4 gd-brand" /> Calendar
        </h2>
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => shift(-1)} className="gd-btn !px-2" aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[7rem] tablet:min-w-[9rem] text-center text-sm font-medium" aria-live="polite">
            {formatISO(`${monthPrefix}-01`, { month: "long", year: "numeric" })}
          </span>
          <button type="button" onClick={() => shift(1)} className="gd-btn !px-2" aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={goToday} className="gd-btn ml-1">
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium gd-muted">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date) => {
              const list = byDate.get(date) ?? [];
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelected(date)}
                  data-outside={!date.startsWith(monthPrefix)}
                  data-today={date === today}
                  data-selected={date === selected}
                  aria-label={`${formatISO(date, { day: "numeric", month: "long" })}: ${list.length} item${list.length === 1 ? "" : "s"}`}
                  aria-pressed={date === selected}
                  className="gd-day gd-panel-strong gd-focus flex min-h-[52px] flex-col items-stretch rounded-lg p-1 text-left md:min-h-[92px]"
                >
                  <span className="gd-daynum flex h-6 w-6 items-center justify-center self-start rounded-full text-xs tabular-nums">
                    {Number(date.slice(8))}
                  </span>
                  {/* Dots on phones, titles on wider screens */}
                  <span className="mt-1 flex flex-wrap gap-0.5 md:hidden">
                    {list.slice(0, 4).map((e) => (
                      <span key={e.id} className={`gd-dot gd-svc-${e.serviceType}`} />
                    ))}
                  </span>
                  <span className="mt-1 hidden flex-col gap-0.5 md:flex">
                    {list.slice(0, 2).map((e) => (
                      <span key={e.id} className={`gd-pill gd-svc-${e.serviceType}`}>
                        {e.title}
                      </span>
                    ))}
                    {list.length > 2 && <span className="px-1 text-[10px] gd-muted">+{list.length - 2} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <Legend />
        </div>

        <aside className="gd-panel-strong rounded-xl p-3">
          <h3 className="text-sm font-semibold">{formatISO(selected, { weekday: "long", day: "numeric", month: "long" })}</h3>
          {dayEvents.length > 0 ? (
            <EventList events={dayEvents} today={today} />
          ) : (
            <p className="mt-2 text-xs gd-muted">Nothing scheduled.</p>
          )}
          <h3 className="mt-4 text-sm font-semibold">Coming up</h3>
          {upcoming.length > 0 ? <EventList events={upcoming} today={today} showDate /> : <p className="mt-2 text-xs gd-muted">Nothing ahead.</p>}
          {overdueCount > 0 && (
            <p className="mt-3 text-xs font-medium gd-danger">
              {overdueCount} item{overdueCount === 1 ? " is" : "s are"} past due. Look back a month to find {overdueCount === 1 ? "it" : "them"}.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}

function EventList({ events, today, showDate }: { events: CalendarEvent[]; today: string; showDate?: boolean }) {
  return (
    <ul className="gd-divide mt-2">
      {events.map((e) => (
        <li key={e.id} className={`gd-svc-${e.serviceType} py-2`}>
          <Link href={e.href} className="gd-focus flex gap-2 rounded-md">
            <span className="gd-dot mt-1.5" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium hover:underline">{e.title}</span>
              <span className={`block truncate text-xs ${e.date < today ? "gd-danger" : "gd-muted"}`}>
                {EVENT_LABELS[e.kind]}
                {e.context ? ` · ${e.context}` : ""}
                {showDate ? ` · ${formatISO(e.date, { day: "numeric", month: "short" })}` : ""}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Legend() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] gd-muted">
      {SERVICE_TYPES.map((s) => (
        <span key={s} className={`gd-svc-${s} flex items-center gap-1.5`}>
          <span className="gd-dot" /> {SERVICES[s].label}
        </span>
      ))}
      <span className="gd-svc-follow_up flex items-center gap-1.5">
        <span className="gd-dot" /> Follow-up
      </span>
    </div>
  );
}
