"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "./submit-button";
import { selectClass } from "./styles";
import { PROJECT_STATUSES, humanize, type Project } from "@/lib/portal/types";
import {
  SERVICE_TYPES,
  SERVICES,
  detailList,
  detailText,
  readDetails,
  type ProjectDetails,
  type ServiceType,
} from "@/lib/projects/services";

type State = { error?: string };

export function ProjectForm({
  action,
  project,
  contacts,
  defaultContactId,
  defaultServiceType,
  cancelHref,
  templates,
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  project?: Project;
  contacts?: { id: string; name: string; company: string | null; kind: string }[];
  templates?: { id: string; name: string }[];
  defaultContactId?: string;
  defaultServiceType?: ServiceType;
  cancelHref: string;
}) {
  const [state, formAction] = useFormState(action, {});
  const [serviceType, setServiceType] = useState<ServiceType>(project?.service_type ?? defaultServiceType ?? "website");
  const fields = SERVICES[serviceType].fields;
  // Only prefill details when the type matches what was saved; switching type starts blank
  const details: ProjectDetails =
    project && project.service_type === serviceType ? readDetails(project.details) : {};

  return (
    <form action={formAction} className="space-y-6 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
        {contacts && (
          <div className="space-y-1.5 tablet:col-span-2">
            <Label htmlFor="contact_id">Client *</Label>
            <select
              id="contact_id"
              name="contact_id"
              required
              className={selectClass}
              defaultValue={defaultContactId ?? ""}
            >
              <option value="" disabled>
                Choose a client…
              </option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.company ? ` · ${c.company}` : ""}
                  {c.kind === "lead" ? " (lead)" : ""}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="space-y-1.5 tablet:col-span-2">
          <Label htmlFor="name">Project name *</Label>
          <Input id="name" name="name" required maxLength={200} defaultValue={project?.name} placeholder="e.g. Business website" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="service_type">Service</Label>
          <select
            id="service_type"
            name="service_type"
            className={selectClass}
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value as ServiceType)}
          >
            {SERVICE_TYPES.map((s) => (
              <option key={s} value={s}>
                {SERVICES[s].label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <select id="status" name="status" className={selectClass} defaultValue={project?.status ?? "planning"}>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="start_date">Start date</Label>
          <Input id="start_date" name="start_date" type="date" defaultValue={project?.start_date ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="due_date">Due date</Label>
          <Input id="due_date" name="due_date" type="date" defaultValue={project?.due_date ?? ""} />
        </div>
      </div>
      {fields.length > 0 && (
        <fieldset className="space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
          <legend className="px-1 text-sm font-medium">{SERVICES[serviceType].label} details</legend>
          <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
            {fields.map((f) => {
              const id = `detail_${f.key}`;
              if (f.kind === "list" && f.options) {
                const chosen = detailList(details, f.key);
                return (
                  <div key={`${serviceType}-${f.key}`} className="space-y-2 tablet:col-span-2">
                    <p className="text-sm font-medium">{f.label}</p>
                    <div className="grid grid-cols-1 gap-2 tablet:grid-cols-2">
                      {f.options.map((o) => (
                        <label key={o} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name={id}
                            value={o}
                            defaultChecked={chosen.includes(o)}
                            className="h-4 w-4 rounded border-neutral-300"
                          />
                          {o}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <div key={`${serviceType}-${f.key}`} className={`space-y-1.5 ${f.kind === "list" ? "tablet:col-span-2" : ""}`}>
                  <Label htmlFor={id}>
                    {f.label}
                    {f.kind === "list" && <span className="font-normal text-neutral-500"> (comma-separated)</span>}
                  </Label>
                  <Input
                    id={id}
                    name={id}
                    type={f.kind === "number" ? "number" : "text"}
                    min={f.kind === "number" ? 1 : undefined}
                    placeholder={f.placeholder}
                    defaultValue={f.kind === "list" ? detailList(details, f.key).join(", ") : detailText(details, f.key) ?? ""}
                  />
                </div>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="description">Description (visible to the client)</Label>
        <Textarea id="description" name="description" rows={4} defaultValue={project?.description ?? ""} />
      </div>
      {!project && templates && (
        <div className="space-y-1.5">
          <Label htmlFor="template_id">Start from template</Label>
          <select
            id="template_id"
            name="template_id"
            className={selectClass}
            defaultValue={templates[0]?.id ?? ""}
          >
            <option value="">No template (empty project)</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-neutral-500">
            Adds the template&apos;s milestones and tasks, with due dates counted from the start date (or today).
          </p>
        </div>
      )}

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex gap-3">
        <SubmitButton pendingText="Saving…">{project ? "Save changes" : "Create project"}</SubmitButton>
        <Button variant="outline" asChild>
          <Link href={cancelHref}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
