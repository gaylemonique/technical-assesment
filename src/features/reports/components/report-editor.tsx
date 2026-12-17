"use client";

import { ChevronLeft, RefreshCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
} from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { FieldHint, Input, Label, Textarea } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";

import { deleteReportAction, regenerateReportAction, updateReportContentAction } from "../actions";
import { formatDuration, formatReportPeriod } from "../dates";
import { kindWording } from "../kinds";
import { newDraftId, sameContent, toDraft, validateDraft, type ReportDraft } from "../draft";
import type { Report, ReportContent, ReportTone } from "../schemas";
import { TONE_OPTIONS } from "../tones";
import { BlockersEditor } from "./blockers-editor";
import { FollowUpsPanel } from "./follow-ups-panel";
import { ListEditor } from "./list-editor";
import type { RenderContext } from "../format";
import { ReportPreview } from "./report-preview";

const AUTOSAVE_DELAY_MS = 1500;
const NEXT_WEEK_MAX = 20;

type ReportEditorProps = {
  report: Report;
  contactName: string | null;
  /** The VA's name and sign-off from Settings, closing the copied text. */
  sender?: RenderContext["sender"];
};

export function ReportEditor({ report: initialReport, contactName, sender }: ReportEditorProps) {
  const id = useId();
  const router = useRouter();

  const [report, setReport] = useState(initialReport);
  const [draft, setDraft] = useState<ReportDraft>(() => toDraft(initialReport.finalContent));
  const [saved, setSaved] = useState<ReportContent>(initialReport.finalContent);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const [copied, setCopied] = useState(initialReport.copiedAt !== null);
  const [notice, setNotice] = useState<string | null>(null);

  const [regenOpen, setRegenOpen] = useState(false);
  const [regenTone, setRegenTone] = useState<ReportTone>(initialReport.tone);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [isRegenerating, startRegenerating] = useTransition();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  const validation = validateDraft(draft);
  const content = validation.content;
  const dirty = !sameContent(content, saved);
  const canSave = validation.ok && dirty && !isSaving;

  function editDraft(patch: Partial<ReportDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaveError(null);
    setNotice(null);
  }

  function addToNextWeek(item: string) {
    if (draft.nextWeek.length >= NEXT_WEEK_MAX) return;
    editDraft({ nextWeek: [...draft.nextWeek, { id: newDraftId(), text: item }] });
    setNotice(`Added to ${wording.next.toLowerCase()}: ${item}`);
  }

  function save() {
    if (!validation.ok || !dirty || isSaving) return;
    const toSave = validation.content;
    startSaving(async () => {
      const result = await updateReportContentAction({ reportId: report.id, content: toSave });
      if (!result.ok) {
        setSaveError(result.error.message);
        return;
      }
      setSaved(toSave);
      setSaveError(null);
    });
  }

  // Debounced autosave: a few quiet seconds after the last valid edit.
  const autosave = useEffectEvent(save);
  useEffect(() => {
    if (!dirty || !validation.ok || saveError) return;
    const timer = setTimeout(autosave, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, saved, dirty, validation.ok, saveError]);

  // Warn before closing the tab or reloading with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // In-app navigation hides this route (cacheComponents keeps it in <Activity>)
  // and cancels the autosave timer, so flush pending valid edits on the way out.
  const pending = useRef({ dirty, valid: validation.ok, content, deleted: false });
  useEffect(() => {
    pending.current = { ...pending.current, dirty, valid: validation.ok, content };
  });
  useEffect(() => {
    const latest = pending;
    const reportId = report.id;
    return () => {
      const { dirty: hasEdits, valid, content: unsaved, deleted } = latest.current;
      if (hasEdits && valid && !deleted) {
        void updateReportContentAction({ reportId, content: unsaved }).then((result) => {
          if (result.ok) setSaved(unsaved);
        });
      }
    };
  }, [report.id]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key.toLowerCase() === "s" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      save();
    }
  }

  function regenerate() {
    setRegenError(null);
    startRegenerating(async () => {
      const result = await regenerateReportAction({ reportId: report.id, tone: regenTone });
      if (!result.ok) {
        setRegenError(result.error.message);
        return;
      }
      setReport(result.data);
      setDraft(toDraft(result.data.finalContent));
      setSaved(result.data.finalContent);
      setSaveError(null);
      setRegenOpen(false);
      setNotice("New draft ready. It replaced your previous edits.");
    });
  }

  function deleteReport() {
    setDeleteError(null);
    startDeleting(async () => {
      const result = await deleteReportAction(report.id);
      if (!result.ok) {
        setDeleteError(result.error.message);
        return;
      }
      pending.current.deleted = true;
      router.push("/reports");
    });
  }

  const status = isSaving
    ? { text: "Saving…", tone: "text-ink-muted" }
    : saveError
      ? { text: `Not saved: ${saveError}`, tone: "text-error" }
      : dirty && !validation.ok
        ? { text: "Not saved yet: fix the issues below.", tone: "text-warning" }
        : dirty
          ? { text: "Unsaved changes", tone: "text-warning" }
          : { text: "All changes saved", tone: "text-ink-muted" };

  const wording = kindWording(report.kind);
  const period = formatReportPeriod(report);
  const subjectEmpty = draft.subject.trim() === "";
  const summaryEmpty = draft.summary.trim() === "";

  return (
    <div onKeyDown={handleKeyDown}>
      <Link
        href="/reports"
        className="focus-ring hit-area text-ink-muted hover:text-ink -ml-1 inline-flex items-center gap-1 rounded-md px-1 text-sm"
      >
        <ChevronLeft aria-hidden className="size-4" />
        History
      </Link>

      <header className="mt-3 mb-6 flex flex-col gap-3 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-ink text-title">{report.clientName}</h1>
          <p className="text-ink-muted">
            {report.projectTitle && (
              <span className="text-ink font-medium">{report.projectTitle} · </span>
            )}
            {report.kind === "daily" ? `Daily update for ${period}` : `Week of ${period}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge>Drafted in {formatDuration(report.generationMs)}</Badge>
            {copied ? <Badge tone="accent">Copied</Badge> : <Badge>Not copied yet</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setRegenError(null);
              setRegenTone(report.tone);
              setRegenOpen(true);
            }}
          >
            <RefreshCw aria-hidden className="size-4" />
            Regenerate
          </Button>
          <Button
            variant="ghost"
            className="text-danger"
            onClick={() => {
              setDeleteError(null);
              setDeleteOpen(true);
            }}
          >
            <Trash2 aria-hidden className="size-4" />
            Delete
          </Button>
        </div>
      </header>

      {notice && <Alert tone="success" title={notice} className="mb-6" />}

      {/* Above the two columns: whether last time's promises are covered is the
          one thing to settle before this report goes out. */}
      <FollowUpsPanel
        followUps={report.followUps}
        kind={report.kind}
        clientName={report.clientName}
        nextWeek={draft.nextWeek.map((entry) => entry.text)}
        onAddToNextWeek={addToNextWeek}
        canAdd={draft.nextWeek.length < NEXT_WEEK_MAX}
        className="mb-6 sm:mb-8"
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        <div className="min-w-0 space-y-5">
          <div className="border-line bg-paper/90 sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur sm:top-[4.25rem] sm:mx-0 sm:px-0">
            <p aria-live="polite" className={cn("text-sm font-medium", status.tone)}>
              {status.text}
            </p>
            <Button size="sm" onClick={save} disabled={!canSave} loading={isSaving}>
              Save
            </Button>
          </div>

          {!validation.ok && (
            <ul className="text-warning space-y-1 text-sm">
              {validation.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}

          <div className="space-y-1.5">
            <Label htmlFor={`${id}-subject`}>Subject</Label>
            <Input
              id={`${id}-subject`}
              value={draft.subject}
              onChange={(event) => editDraft({ subject: event.target.value })}
              maxLength={200}
              aria-invalid={subjectEmpty || undefined}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${id}-summary`}>Summary</Label>
            <Textarea
              id={`${id}-summary`}
              value={draft.summary}
              onChange={(event) => editDraft({ summary: event.target.value })}
              maxLength={1200}
              rows={4}
              className="field-sizing-content"
              aria-invalid={summaryEmpty || undefined}
            />
          </div>

          <ListEditor
            label="Accomplishments"
            itemName="accomplishment"
            items={draft.accomplishments}
            onChange={(accomplishments) => editDraft({ accomplishments })}
          />
          <ListEditor
            label="In progress"
            itemName="in-progress item"
            items={draft.inProgress}
            onChange={(inProgress) => editDraft({ inProgress })}
          />
          <BlockersEditor
            blockers={draft.blockers}
            onChange={(blockers) => editDraft({ blockers })}
          />
          <ListEditor
            label={wording.next}
            itemName={report.kind === "daily" ? "item for tomorrow" : "next-week item"}
            items={draft.nextWeek}
            onChange={(nextWeek) => editDraft({ nextWeek })}
          />

          <div className="max-w-48 space-y-1.5">
            <Label htmlFor={`${id}-hours`}>Hours worked</Label>
            <Input
              id={`${id}-hours`}
              type="number"
              inputMode="decimal"
              min={0}
              max={168}
              step={0.25}
              value={draft.hours}
              onChange={(event) => editDraft({ hours: event.target.value })}
              aria-describedby={`${id}-hours-hint`}
            />
            <FieldHint id={`${id}-hours-hint`}>Leave empty to leave hours out.</FieldHint>
          </div>
        </div>

        {/* Single column (phones, tablets): preview and Copy first, since reading
            and copying is the main job there; the edit fields follow. */}
        <aside className="order-first min-w-0 space-y-6 lg:sticky lg:top-[5.5rem] lg:order-none lg:self-start">
          <ReportPreview
            reportId={report.id}
            content={content}
            context={{ clientName: report.clientName, contactName, kind: report.kind, sender }}
            onCopied={() => {
              setCopied(true);
              save();
            }}
          />

          <details className="group border-line border-t">
            <summary className="focus-ring text-ink cursor-pointer rounded-sm py-3 text-sm font-medium select-none">
              Original notes
            </summary>
            <pre className="text-ink-muted max-h-80 overflow-auto overscroll-contain pb-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap">
              {report.rawNotes}
            </pre>
          </details>
        </aside>
      </div>

      <Dialog
        open={regenOpen}
        onClose={() => {
          if (!isRegenerating) setRegenOpen(false);
        }}
        dismissible={!isRegenerating}
        title="Regenerate this report?"
        description="Weekwrap drafts a fresh report from your original notes. It replaces the current report, including your edits."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setRegenOpen(false)}
              disabled={isRegenerating}
            >
              Cancel
            </Button>
            <Button onClick={regenerate} loading={isRegenerating}>
              {isRegenerating ? "Redrafting…" : "Replace with new draft"}
            </Button>
          </>
        }
      >
        <SegmentedControl
          legend="Tone"
          options={TONE_OPTIONS}
          value={regenTone}
          onChange={setRegenTone}
          disabled={isRegenerating}
        />
        <p aria-live="polite" className="text-ink-muted text-sm">
          {isRegenerating ? "Drafting a new version… this usually takes 10 to 30 seconds." : null}
        </p>
        {regenError && (
          <Alert tone="error" title="The report wasn't regenerated.">
            {regenError}
          </Alert>
        )}
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteReport}
        pending={isDeleting}
        error={deleteError}
        destructive
        title="Delete this report?"
        description={`The ${report.clientName} report for ${period} will be gone for good, along with its original notes.`}
        confirmLabel="Delete report"
      />
    </div>
  );
}
