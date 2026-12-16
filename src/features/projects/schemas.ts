import { z } from "zod";

export const PROJECT_TITLE_MAX = 120;
export const PROJECT_DESCRIPTION_MAX = 1000;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

const projectFields = {
  title: z.string().trim().min(1, "Give the project a title.").max(PROJECT_TITLE_MAX),
  description: optionalText(PROJECT_DESCRIPTION_MAX),
};

export const projectInputSchema = z.object({ clientId: z.uuid(), ...projectFields });
export type ProjectInput = z.infer<typeof projectInputSchema>;

/** A project stays with its client; only its title and description change. */
export const updateProjectInputSchema = z.object({ id: z.uuid(), ...projectFields });
export type UpdateProjectInput = z.infer<typeof updateProjectInputSchema>;

export const setProjectArchivedInputSchema = z.object({ id: z.uuid(), archived: z.boolean() });
export type SetProjectArchivedInput = z.infer<typeof setProjectArchivedInputSchema>;

export const deleteProjectInputSchema = z.object({ id: z.uuid() });

/** A titled piece of work for one client, e.g. "Website redesign". */
export type Project = {
  id: string;
  clientId: string;
  title: string;
  /** What the work is, in the user's words; given to the AI as context. */
  description: string | null;
  /** Archived projects leave the new-report picker but keep their reports. */
  archived: boolean;
  createdAt: string;
};
