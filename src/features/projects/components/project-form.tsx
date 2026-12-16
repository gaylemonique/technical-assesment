"use client";

import { useId, useState, useTransition, type FormEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/field";

import { createProjectAction, updateProjectAction } from "../actions";
import { PROJECT_DESCRIPTION_MAX, PROJECT_TITLE_MAX, type Project } from "../schemas";

/** Adds a project to a client, or edits one when `project` is given. */
export function ProjectForm({
  clientId,
  project,
  onSaved,
  onCancel,
}: {
  clientId: string;
  project?: Project;
  onSaved: (project: Project) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError("Give the project a title.");
      return;
    }
    setTitleError(null);
    setError(null);
    startSaving(async () => {
      const result = project
        ? await updateProjectAction({ id: project.id, title, description })
        : await createProjectAction({ clientId, title, description });
      if (result.ok) {
        onSaved(result.data);
        return;
      }
      const message =
        result.error.code === "CONFLICT"
          ? result.error.message
          : result.error.fieldErrors?.title?.[0];
      if (message) setTitleError(message);
      else setError(result.error.message);
    });
  }

  return (
    <form onSubmit={save} noValidate className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-title`}>Project title</Label>
        <Input
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={PROJECT_TITLE_MAX}
          placeholder="e.g. Website redesign"
          aria-invalid={titleError ? true : undefined}
          aria-describedby={titleError ? `${id}-title-error` : undefined}
          disabled={isSaving}
          required
        />
        <FieldError id={`${id}-title-error`} message={titleError} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-description`}>What is it? (optional)</Label>
        <Textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={PROJECT_DESCRIPTION_MAX}
          rows={2}
          placeholder="e.g. New marketing site on Webflow, launching in March"
          aria-describedby={`${id}-description-hint`}
          disabled={isSaving}
        />
        <FieldHint id={`${id}-description-hint`}>
          Helps Weekwrap read your notes; it never appears in the report by itself.
        </FieldHint>
      </div>
      {error && (
        <Alert tone="error" title="The project wasn't saved.">
          {error}
        </Alert>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={isSaving}>
          {project ? "Save project" : "Add project"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
