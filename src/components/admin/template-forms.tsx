"use client";

import { useEffect, useRef } from "react";
import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "./submit-button";

type State = { error?: string; ok?: string };
type Action = (prev: State, formData: FormData) => Promise<State>;

function Status({ state }: { state: State }) {
  if (state.error) return <p className="text-sm text-red-600">{state.error}</p>;
  if (state.ok) return <p className="text-sm text-emerald-700">{state.ok}</p>;
  return null;
}

export function TemplateDetailsForm({
  action,
  defaults,
  submitText,
}: {
  action: Action;
  defaults?: { name: string; description: string | null };
  submitText: string;
}) {
  const [state, formAction] = useFormState(action, {});
  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Template name *</Label>
        <Input id="name" name="name" required maxLength={200} defaultValue={defaults?.name} placeholder="e.g. E-commerce store" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={2} defaultValue={defaults?.description ?? ""} />
      </div>
      <Status state={state} />
      <SubmitButton size="sm" pendingText="Saving…">
        {submitText}
      </SubmitButton>
    </form>
  );
}

export function TemplateMilestoneForm({
  action,
  defaults,
  submitText,
  resetOnSuccess = false,
}: {
  action: Action;
  defaults?: { title: string; description: string | null; day_offset: number; tasks: string[] };
  submitText: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useFormState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    if (resetOnSuccess && submitted.current && !state.error) formRef.current?.reset();
    submitted.current = false;
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={formRef}
      action={(fd) => {
        submitted.current = true;
        formAction(fd);
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-1 gap-3 tablet:grid-cols-[1fr_140px]">
        <div className="space-y-1.5">
          <Label>Milestone title *</Label>
          <Input name="title" required maxLength={200} defaultValue={defaults?.title} className="bg-white" />
        </div>
        <div className="space-y-1.5">
          <Label>Due after (days)</Label>
          <Input name="day_offset" type="number" min={0} max={3650} defaultValue={defaults?.day_offset ?? 0} className="bg-white" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Description (the client sees this)</Label>
        <Textarea name="description" rows={2} defaultValue={defaults?.description ?? ""} className="bg-white" />
      </div>
      <div className="space-y-1.5">
        <Label>Internal tasks (one per line)</Label>
        <Textarea name="tasks" rows={4} defaultValue={defaults?.tasks.join("\n") ?? ""} className="bg-white font-mono text-xs" />
      </div>
      <Status state={state} />
      <SubmitButton size="sm" pendingText="Saving…">
        {submitText}
      </SubmitButton>
    </form>
  );
}
