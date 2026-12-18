"use client";

import { useEffect, useState, useTransition } from "react";
import { X } from "lucide-react";
import { addTask, deleteTask, toggleTask } from "@/app/admin/(crm)/projects/actions";
import { ActionForm } from "@/components/shared/action-form";
import { todayISO } from "@/lib/billing/types";

export type TaskRow = {
  id: string;
  title: string;
  done: boolean;
  due_date: string | null;
  milestone_id: string | null;
};

export function TaskList({
  projectId,
  milestoneId,
  tasks,
}: {
  projectId: string;
  milestoneId: string | null;
  tasks: TaskRow[];
}) {
  const [items, setItems] = useState(tasks);
  useEffect(() => setItems(tasks), [tasks]);
  const [, startTransition] = useTransition();
  const today = todayISO();

  return (
    <div className="space-y-1">
      {items.length > 0 && (
        <ul className="space-y-1">
          {items.map((t) => (
            <li key={t.id} className="group flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={t.done}
                aria-label={t.title}
                className="h-4 w-4 shrink-0"
                onChange={(e) => {
                  const done = e.target.checked;
                  setItems((xs) => xs.map((x) => (x.id === t.id ? { ...x, done } : x)));
                  startTransition(() => toggleTask(projectId, t.id, done));
                }}
              />
              <span className={`min-w-0 flex-1 ${t.done ? "text-neutral-400 line-through" : ""}`}>{t.title}</span>
              {t.due_date && !t.done && (
                <span className={`text-xs ${t.due_date < today ? "font-medium text-red-600" : "text-neutral-400"}`}>
                  {new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short" }).format(
                    new Date(`${t.due_date}T00:00:00`)
                  )}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setItems((xs) => xs.filter((x) => x.id !== t.id));
                  startTransition(() => deleteTask(projectId, t.id));
                }}
                className="rounded p-0.5 text-neutral-300 opacity-0 hover:text-red-600 [@media(hover:none)]:opacity-100 focus:opacity-100 group-hover:opacity-100"
                aria-label={`Delete task ${t.title}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={addTask.bind(null, projectId, milestoneId)} resetOnSuccess className="flex gap-2 pt-1">
        <input
          name="title"
          placeholder="+ Add task"
          className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm placeholder:text-neutral-400 hover:border-neutral-200 focus:border-neutral-300 focus:bg-white focus:outline-none"
          aria-label="New task"
        />
      </ActionForm>
    </div>
  );
}
