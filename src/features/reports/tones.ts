import { REPORT_TONES, type ReportTone } from "./schemas";

export const TONE_LABELS: Record<ReportTone, string> = {
  formal: "Formal",
  friendly: "Friendly",
  concise: "Concise",
};

export const TONE_OPTIONS = REPORT_TONES.map((value) => ({ value, label: TONE_LABELS[value] }));
