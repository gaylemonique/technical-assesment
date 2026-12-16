import { describe, expect, it } from "vitest";

import { DISPLAY_COOKIE, DISPLAY_SCRIPT, displayAttributes, serializeDisplay } from "./display";
import { appearanceInputSchema, settingsInputSchema } from "./schemas";

describe("display preferences", () => {
  const custom = {
    theme: "dark",
    palette: "ocean",
    textSize: "large",
    density: "comfortable",
    reduceMotion: true,
  } as const;
  const defaults = {
    theme: "system",
    palette: "mono",
    textSize: "standard",
    density: "compact",
    reduceMotion: false,
  } as const;

  it("serializes to a compact cookie value", () => {
    expect(serializeDisplay(custom)).toBe("dark.large.comfortable.1.ocean");
    expect(serializeDisplay(defaults)).toBe("system.standard.compact.0.mono");
  });

  it("sets <html> attributes only for non-default choices", () => {
    expect(displayAttributes(custom)).toEqual({
      theme: "dark",
      palette: "ocean",
      textSize: "large",
      density: "comfortable",
      motion: "reduce",
    });
    expect(Object.values(displayAttributes(defaults)).every((v) => v === undefined)).toBe(true);
  });

  it("applies the cookie before paint and ignores unknown values", () => {
    const run = (cookie: string) => {
      document.documentElement.removeAttribute("data-theme");
      document.documentElement.removeAttribute("data-text-size");
      document.documentElement.removeAttribute("data-density");
      document.documentElement.removeAttribute("data-motion");
      document.documentElement.removeAttribute("data-palette");
      document.cookie = `${DISPLAY_COOKIE}=${cookie}; path=/`;
      new Function(DISPLAY_SCRIPT)();
      return { ...document.documentElement.dataset };
    };
    expect(run("dark.large.comfortable.1.ocean")).toMatchObject({
      theme: "dark",
      palette: "ocean",
      textSize: "large",
      density: "comfortable",
      motion: "reduce",
    });
    expect(run("neon.huge.<script>.9.indexOf")).toEqual({});
    expect(run("system.standard.compact.0.mono")).toEqual({});
    // Cookies written before palettes existed still apply.
    expect(run("dark.standard.compact.0")).toEqual({ theme: "dark" });
  });
});

describe("settingsInputSchema", () => {
  const valid = {
    displayName: " Sam ",
    signOff: "Thanks",
    textSize: "standard",
    density: "compact",
    reduceMotion: false,
  };

  it("trims text fields", () => {
    expect(settingsInputSchema.parse(valid).displayName).toBe("Sam");
  });

  it("rejects overlong names and unknown display values", () => {
    expect(settingsInputSchema.safeParse({ ...valid, displayName: "x".repeat(81) }).success).toBe(
      false,
    );
    expect(settingsInputSchema.safeParse({ ...valid, textSize: "huge" }).success).toBe(false);
  });
});

describe("appearanceInputSchema", () => {
  it("accepts a theme or a palette on its own", () => {
    expect(appearanceInputSchema.safeParse({ theme: "dark" }).success).toBe(true);
    expect(appearanceInputSchema.safeParse({ palette: "forest" }).success).toBe(true);
  });

  it("rejects an empty change, 'system' from the toggle and unknown palettes", () => {
    expect(appearanceInputSchema.safeParse({}).success).toBe(false);
    expect(appearanceInputSchema.safeParse({ theme: "system" }).success).toBe(false);
    expect(appearanceInputSchema.safeParse({ palette: "neon" }).success).toBe(false);
  });
});
