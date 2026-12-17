import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PalettePicker } from "./palette-picker";

const updateAppearance = vi.fn();
vi.mock("../actions", () => ({
  updateAppearanceAction: (input: unknown) => updateAppearance(input),
}));

afterEach(() => {
  delete document.documentElement.dataset.palette;
  updateAppearance.mockReset();
});

describe("PalettePicker", () => {
  it("marks the saved palette as selected", () => {
    render(<PalettePicker palette="plum" />);
    expect(screen.getByRole("radio", { name: "Plum" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Ballpoint" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("recolours the app at once and saves the choice", async () => {
    updateAppearance.mockResolvedValue({ ok: true, data: {} });
    render(<PalettePicker palette="mono" />);

    await userEvent.click(screen.getByRole("radio", { name: "Ocean" }));

    expect(document.documentElement.dataset.palette).toBe("ocean");
    expect(updateAppearance).toHaveBeenCalledWith({ palette: "ocean" });
    expect(await screen.findByText("Ocean palette saved.")).toBeInTheDocument();
  });

  it("removes the attribute for Ballpoint, the default look", async () => {
    updateAppearance.mockResolvedValue({ ok: true, data: {} });
    document.documentElement.dataset.palette = "teal";
    render(<PalettePicker palette="teal" />);

    await userEvent.click(screen.getByRole("radio", { name: "Ballpoint" }));

    expect(document.documentElement.dataset.palette).toBeUndefined();
  });

  it("switches back and explains when the save fails", async () => {
    updateAppearance.mockResolvedValue({
      ok: false,
      error: { code: "INTERNAL", message: "Please try again." },
    });
    render(<PalettePicker palette="mono" />);

    await userEvent.click(screen.getByRole("radio", { name: "Ember" }));

    await waitFor(() => expect(document.documentElement.dataset.palette).toBeUndefined());
    expect(screen.getByRole("radio", { name: "Ballpoint" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByText(/Couldn't save the palette/)).toBeInTheDocument();
  });
});
