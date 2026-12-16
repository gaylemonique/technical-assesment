import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HEADLINE_PHRASES, RotatingHeadline } from "./rotating-headline";

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
}

describe("RotatingHeadline", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("gives screen readers one fixed sentence", () => {
    mockReducedMotion(false);
    render(<RotatingHeadline />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      /your EOW and EOD reports, written in a minute/i,
    );
  });

  it("erases the first phrase and types the next", () => {
    mockReducedMotion(false);
    const { container } = render(<RotatingHeadline />);
    const visible = () => container.querySelector("[aria-hidden]")?.textContent ?? "";
    expect(visible()).toContain(HEADLINE_PHRASES[0]);

    // Each step schedules the next after React re-renders, so advance in small ticks.
    for (let i = 0; i < 200; i++) act(() => vi.advanceTimersByTime(50));
    expect(visible()).not.toContain(HEADLINE_PHRASES[0]);
    expect(HEADLINE_PHRASES.slice(1).some((phrase) => visible().includes(phrase))).toBe(true);
  });

  it("stays on the first phrase with reduced motion", () => {
    mockReducedMotion(true);
    const { container } = render(<RotatingHeadline />);
    act(() => vi.advanceTimersByTime(10_000));
    expect(container.querySelector("[aria-hidden]")?.textContent).toContain(HEADLINE_PHRASES[0]);
    expect(container.querySelector(".type-caret")).toBeNull();
  });
});
