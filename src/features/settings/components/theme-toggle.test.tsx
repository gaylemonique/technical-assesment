import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "./theme-toggle";

const setThemeAction = vi.fn();
vi.mock("../actions", () => ({
  updateAppearanceAction: (input: unknown) => setThemeAction(input),
}));

afterEach(() => {
  delete document.documentElement.dataset.theme;
  setThemeAction.mockReset();
});

describe("ThemeToggle", () => {
  it("switches to dark at once and saves the choice", async () => {
    setThemeAction.mockResolvedValue({ ok: true, data: {} });
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(setThemeAction).toHaveBeenCalledWith({ theme: "dark" });
    expect(await screen.findByRole("status")).toHaveTextContent("Dark theme on.");
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  });

  it("starts from the saved theme on the page", () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  });

  it("switches back and explains when the save fails", async () => {
    setThemeAction.mockResolvedValue({
      ok: false,
      error: { code: "INTERNAL", message: "Please try again." },
    });
    render(<ThemeToggle />);

    await act(() => userEvent.click(screen.getByRole("button", { name: "Switch to dark theme" })));

    await waitFor(() => expect(document.documentElement.dataset.theme).toBeUndefined());
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't save the theme.");
  });
});
