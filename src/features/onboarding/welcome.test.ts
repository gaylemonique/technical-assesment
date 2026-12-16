import { describe, expect, it } from "vitest";

import { shouldShowWelcome } from "./welcome";

describe("shouldShowWelcome", () => {
  it("shows on the first page of a visit", () => {
    expect(shouldShowWelcome({ welcomedThisSession: false, startParam: undefined })).toBe(true);
  });

  it("hides once the session has been welcomed", () => {
    expect(shouldShowWelcome({ welcomedThisSession: true, startParam: undefined })).toBe(false);
  });

  it("hides when a welcome button sent the user to the form", () => {
    expect(shouldShowWelcome({ welcomedThisSession: false, startParam: "" })).toBe(false);
  });

  it("shows when asked for explicitly (the logo), even mid-visit", () => {
    expect(
      shouldShowWelcome({ welcomedThisSession: true, startParam: undefined, welcomeParam: "" }),
    ).toBe(true);
  });
});
