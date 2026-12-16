"use client";

import { Archive, ArchiveRestore, FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";

import { deleteProjectAction, setProjectArchivedAction } from "../actions";
import type { Project } from "../schemas";
import { ProjectForm } from "./project-form";

/** One client's projects on the Clients page: add, edit, archive and delete. */
export function ClientProjects({
  clientId,
  clientName,
  projects,
}: {
  clientId: string;
  clientName: string;
  projects: Project[];
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [isDeleting, startDelete] = useTransition();
  const [isArchiving, startArchive] = useTransition();

  const active = projects.filter((project) => !project.archived);
  const archived = projects.filter((project) => project.archived);
  const shown = showArchived ? [...active, ...archived] : active;

  function setArchived(project: Project, value: boolean) {
    startArchive(async () => {
      const result = await setProjectArchivedAction({ id: project.id, archived: value });
      setNotice(
        result.ok
          ? `${value ? "Archived" : "Restored"} ${project.title}.`
          : `Couldn't update ${project.title}. ${result.error.message}`,
      );
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const target = deleting;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteProjectAction({ id: target.id });
      if (!result.ok) {
        setDeleteError(result.error.message);
        return;
      }
      setDeleting(null);
      setNotice(`Deleted ${target.title}.`);
    });
  }

  return (
    <section aria-label={`${clientName} projects`} className="border-line mt-3 border-t pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-ink-muted flex items-center gap-1.5 text-sm font-medium">
          <FolderOpen aria-hidden className="size-4" />
          Projects
          {active.length > 0 && <span className="tabular-nums">({active.length})</span>}
        </h3>
        <div className="flex gap-1">
          {archived.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={showArchived}
              onClick={() => setShowArchived((value) => !value)}
            >
              {showArchived ? "Hide archived" : `Show archived (${archived.length})`}
            </Button>
          )}
          {!adding && (
            <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
              <Plus aria-hidden className="size-3.5" />
              Add project<span className="sr-only"> for {clientName}</span>
            </Button>
          )}
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {notice}
      </p>

      {adding && (
        <div className="bg-surface-muted mt-2 rounded-md p-3">
          <ProjectForm
            clientId={clientId}
            onSaved={(project) => {
              setAdding(false);
              setNotice(`Added ${project.title}.`);
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {shown.length === 0 && !adding ? (
        <p className="text-ink-muted mt-1 text-sm">
          None yet. Add one to keep a separate history, like &ldquo;Website redesign&rdquo;.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {shown.map((project) =>
            editingId === project.id ? (
              <li key={project.id} className="bg-surface-muted rounded-md p-3">
                <ProjectForm
                  clientId={clientId}
                  project={project}
                  onSaved={(saved) => {
                    setEditingId(null);
                    setNotice(`Saved ${saved.title}.`);
                  }}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            ) : (
              <li
                key={project.id}
                className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-ink text-sm font-medium">
                    {project.title}
                    {project.archived && (
                      <span className="text-ink-muted font-normal"> · archived</span>
                    )}
                  </p>
                  {project.description && (
                    <p className="text-ink-muted text-sm">{project.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setEditingId(project.id)}>
                    <Pencil aria-hidden className="size-3.5" />
                    Edit<span className="sr-only"> {project.title}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isArchiving}
                    onClick={() => setArchived(project, !project.archived)}
                  >
                    {project.archived ? (
                      <ArchiveRestore aria-hidden className="size-3.5" />
                    ) : (
                      <Archive aria-hidden className="size-3.5" />
                    )}
                    {project.archived ? "Restore" : "Archive"}
                    <span className="sr-only"> {project.title}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleting(project);
                    }}
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                    Delete<span className="sr-only"> {project.title}</span>
                  </Button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        pending={isDeleting}
        error={deleteError}
        destructive
        title={`Delete ${deleting?.title ?? "project"}?`}
        description="Its reports stay in History as general updates for the client. Archive it instead to keep the project too."
        confirmLabel="Delete project"
      />
    </section>
  );
}
