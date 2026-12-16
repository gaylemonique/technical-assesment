import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { markSvg } from "./mark";

describe("markSvg", () => {
  it("matches the static favicon, so the tab icon and the logo never drift apart", () => {
    const file = readFileSync(resolve(__dirname, "../../app/icon.svg"), "utf8").trim();
    expect(file).toBe(markSvg());
  });

  it("drops the corner radius for platforms that mask the icon themselves", () => {
    expect(markSvg({ rounded: false })).not.toContain('rx="15"');
  });
});
