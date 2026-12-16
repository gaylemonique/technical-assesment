"use client";

import { Pencil, Plus, Sparkles, Trash2, Users } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ClientProjects } from "@/features/projects/components/client-projects";
import type { Project } from "@/features/projects/schemas";
import { suggestStyleNotesAction } from "@/features/reports/actions";
import type { StyleSuggestionsResult } from "@/features/reports/schemas";
import { TONE_LABELS } from "@/features/reports/tones";

import { deleteClientAction } from "../actions";
import type { Client } from "../schemas";
import { ClientForm } from "./client-form";
import { LearnStyleDialog } from "./learn-style-dialog";

export function ClientsManager({
  clients,
  projects = [],
}: {
  clients: Client[];
  projects?: Project[];
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Client | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [learning, setLearning] = useState<Client | null>(null);
  const [suggestions, setSuggestions] = useState<StyleSuggestionsResult | null>(null);
  const [learnError, setLearnError] = useState<string | null>(null);
  const [isLearning, startLearning] = useTransition();
  // Ignores a late answer after the dialog was closed or reopened for another client.
  const learnRequest = useRef(0);

  function learnFromEdits(client: Client) {
    const request = ++learnRequest.current;
    setLearning(client);
    setSuggestions(null);
    setLearnError(null);
    startLearning(async () => {
      const result = await suggestStyleNotesAction({ clientId: client.id });
      if (request !== learnRequest.current) return;
      if (result.ok) setSuggestions(result.data);
      else setLearnError(result.error.message);
    });
  }

  const showAddForm = adding || clients.length === 0;

  function confirmDelete() {
    if (!deleting) return;
    const target = deleting;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteClientAction({ id: target.id });
      if (!result.ok) {
        setDeleteError(result.error.message);
        return;
      }
      setDeleting(null);
      setNotice(`Deleted ${target.name}.`);
    });
  }

  return (
    <div className="space-y-5">
      <p aria-live="polite" className="sr-only">
        {notice}
      </p>

      {showAddForm ? (
        <Card aria-labelledby="add-client-heading">
          <h2 id="add-client-heading" className="text-section mb-4">
            {clients.length === 0 ? "Add your first client" : "Add a client"}
          </h2>
          <ClientForm
            onSaved={(client) => {
              setAdding(false);
              setNotice(`Added ${client.name}.`);
            }}
            onCancel={clients.length > 0 ? () => setAdding(false) : undefined}
          />
        </Card>
      ) : (
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <Plus aria-hidden className="size-4" />
          Add client
        </Button>
      )}

      {clients.length === 0 ? (
        // The add form already says "Add your first client"; don't repeat it.
        showAddForm ? null : (
          <EmptyState
            icon={Users}
            title="No clients yet"
            description="Each client gets its own default tone and style notes, so every report sounds right for them."
          />
        )
      ) : (
        <ul className="divide-line bg-surface divide-y rounded-lg border border-transparent px-4 shadow-[var(--shadow-soft)] sm:px-5">
          {clients.map((client) => (
            <li key={client.id} className="py-4">
              {editingId === client.id ? (
                <div className="py-2">
                  <h2 className="sr-only">Edit {client.name}</h2>
                  <ClientForm
                    client={client}
                    onSaved={(saved) => {
                      setEditingId(null);
                      setNotice(`Saved ${saved.name}.`);
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-ink font-semibold">{client.name}</h2>
                    <p className="text-ink-muted text-sm">
                      {client.contactName ? `Reports go to ${client.contactName}. ` : ""}
                      {client.reportKind === "daily" ? "Daily" : "Weekly"} reports,{" "}
                      {TONE_LABELS[client.tone].toLowerCase()} tone.
                    </p>
                    {client.styleNotes && (
                      <p className="text-ink-muted max-w-prose text-sm whitespace-pre-line">
                        {client.styleNotes}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1">
                    <Button variant="ghost" size="sm" onClick={() => learnFromEdits(client)}>
                      <Sparkles aria-hidden className="size-3.5" />
                      Learn from edits<span className="sr-only"> to {client.name} reports</span>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditingId(client.id)}>
                      <Pencil aria-hidden className="size-3.5" />
                      Edit<span className="sr-only"> {client.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleting(client);
                      }}
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                      Delete<span className="sr-only"> {client.name}</span>
                    </Button>
                  </div>
                </div>
              )}
              {editingId !== client.id && (
                <ClientProjects
                  clientId={client.id}
                  clientName={client.name}
                  projects={projects.filter((project) => project.clientId === client.id)}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {learning && (
        <LearnStyleDialog
          key={learning.id}
          client={learning}
          result={suggestions}
          loading={isLearning}
          error={learnError}
          onRetry={() => learnFromEdits(learning)}
          onClose={() => {
            learnRequest.current += 1;
            setLearning(null);
          }}
          onApplied={(saved, added) => {
            setLearning(null);
            setNotice(`Added ${added} style ${added === 1 ? "note" : "notes"} to ${saved.name}.`);
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        pending={isDeleting}
        error={deleteError}
        destructive
        title={`Delete ${deleting?.name ?? "client"}?`}
        description="This also deletes this client's projects and every report you've written for them. It can't be undone."
        confirmLabel="Delete client and reports"
      />
    </div>
  );
}
