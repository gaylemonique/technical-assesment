import { z } from "zod";

export const THEMES = ["system", "light", "dark"] as const;
export const TEXT_SIZES = ["standard", "large"] as const;
export const DENSITIES = ["compact", "comfortable"] as const;
/** "mono" is the original black and white; each other palette swaps the accent colour. */
export const PALETTES = ["mono", "ocean", "teal", "forest", "plum", "pink", "ember"] as const;

export type Theme = (typeof THEMES)[number];
export type TextSize = (typeof TEXT_SIZES)[number];
export type Density = (typeof DENSITIES)[number];
export type Palette = (typeof PALETTES)[number];

export const SETTINGS_TEXT_MAX = 80;

/**
 * What the settings form sends. Blank name or sign-off means "use the default".
 * Theme and palette aren't here: they save on their own the moment they change
 * (appearanceInputSchema), from the header toggle and the palette picker.
 */
export const settingsInputSchema = z.object({
  displayName: z.string().trim().max(SETTINGS_TEXT_MAX, "Keep your name under 80 characters."),
  signOff: z.string().trim().max(SETTINGS_TEXT_MAX, "Keep the sign-off under 80 characters."),
  textSize: z.enum(TEXT_SIZES),
  density: z.enum(DENSITIES),
  reduceMotion: z.boolean(),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;

/** The header toggle picks light or dark; "system" is only the default before the first toggle. */
export const TOGGLE_THEMES = ["light", "dark"] as const;
export type ToggleTheme = (typeof TOGGLE_THEMES)[number];

/** One autosaved appearance change: the theme toggle or the palette picker. */
export const appearanceInputSchema = z
  .object({ theme: z.enum(TOGGLE_THEMES).optional(), palette: z.enum(PALETTES).optional() })
  .refine((input) => input.theme !== undefined || input.palette !== undefined, {
    message: "Nothing to change.",
  });
export type AppearanceInput = z.infer<typeof appearanceInputSchema>;

export type Settings = {
  /** Signs every copied email and Slack message; null until the user sets it. */
  displayName: string | null;
  /** Closing line, e.g. "Thanks"; null means the default "Best regards". */
  signOff: string | null;
  /** "system" follows the device's light/dark setting. */
  theme: Theme;
  palette: Palette;
  textSize: TextSize;
  density: Density;
  reduceMotion: boolean;
};

export type DisplayPreferences = Pick<
  Settings,
  "theme" | "palette" | "textSize" | "density" | "reduceMotion"
>;

/** What a user who never opened Settings gets. */
export const DEFAULT_SETTINGS: Settings = {
  displayName: null,
  signOff: null,
  theme: "system",
  palette: "mono",
  textSize: "standard",
  density: "compact",
  reduceMotion: false,
};
