import { z } from "zod";

import {
  reportKindSchema,
  reportToneSchema,
  type ReportKind,
  type ReportTone,
} from "@/features/reports/schemas";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

export const clientInputSchema = z.object({
  name: z.string().trim().min(1, "Client name is required.").max(80),
  contactName: optionalText(80),
  tone: reportToneSchema,
  reportKind: reportKindSchema,
  styleNotes: optionalText(1000),
});
export type ClientInput = z.infer<typeof clientInputSchema>;

export const updateClientInputSchema = clientInputSchema.extend({ id: z.uuid() });
export type UpdateClientInput = z.infer<typeof updateClientInputSchema>;

export const deleteClientInputSchema = z.object({ id: z.uuid() });

export type Client = {
  id: string;
  name: string;
  contactName: string | null;
  tone: ReportTone;
  reportKind: ReportKind;
  styleNotes: string | null;
  createdAt: string;
};
