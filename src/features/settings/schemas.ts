import { z } from "zod";

export const THEMES = ["system", "light", "dark"] as const;
export const TEXT_SIZES = ["standard", "large"] as const;
export const DENSITIES = ["compact", "comfortable"] as const;

export type Theme = (typeof THEMES)[number];
export type TextSize = (typeof TEXT_SIZES)[number];
export type Density = (typeof DENSITIES)[number];

export const SETTINGS_TEXT_MAX = 80;

/** What the settings form sends. Blank name or sign-off means "use the default". */
export const settingsInputSchema = z.object({
  displayName: z.string().trim().max(SETTINGS_TEXT_MAX, "Keep your name under 80 characters."),
  signOff: z.string().trim().max(SETTINGS_TEXT_MAX, "Keep the sign-off under 80 characters."),
  theme: z.enum(THEMES),
  textSize: z.enum(TEXT_SIZES),
  density: z.enum(DENSITIES),
  reduceMotion: z.boolean(),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;

export type Settings = {
  /** Signs every copied email and Slack message; null until the user sets it. */
  displayName: string | null;
  /** Closing line, e.g. "Thanks"; null means the default "Best regards". */
  signOff: string | null;
  /** "system" follows the device's light/dark setting. */
  theme: Theme;
  textSize: TextSize;
  density: Density;
  reduceMotion: boolean;
};

export type DisplayPreferences = Pick<Settings, "theme" | "textSize" | "density" | "reduceMotion">;

/** What a user who never opened Settings gets. */
export const DEFAULT_SETTINGS: Settings = {
  displayName: null,
  signOff: null,
  theme: "system",
  textSize: "standard",
  density: "compact",
  reduceMotion: false,
};
