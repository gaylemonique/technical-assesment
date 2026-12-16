import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CopyButton } from "./copy-button";

const actions = vi.hoisted(() => ({ markReportCopiedAction: vi.fn() }));
vi.mock("../actions", () => actions);

const reportId = "8d0f7a4e-5c1b-4e7a-9a43-0d6b2c3f1a11";

function stubClipboard(writeText: (text: string) => Promise<void>) {
  const mock = vi.fn(writeText);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: mock },
    configurable: true,
  });
  return mock;
}

describe("CopyButton", () => {
  beforeEach(() => {
    actions.markReportCopiedAction.mockResolvedValue({ ok: true, data: undefined });
  });

  it("copies the text, records the copy and confirms", async () => {
    const user = userEvent.setup();
    const writeText = stubClipboard(() => Promise.resolve());
    const onCopied = vi.fn();
    render(
      <CopyButton
        reportId={reportId}
        format="email"
        getText={() => "Hi Mark, here's your week."}
        onCopied={onCopied}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(writeText).toHaveBeenCalledWith("Hi Mark, here's your week.");
    expect(actions.markReportCopiedAction).toHaveBeenCalledWith({ reportId, format: "email" });
    expect(onCopied).toHaveBeenCalledOnce();
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.getByText(/Copied the email/)).toBeInTheDocument();
  });

  it("explains when the browser blocks the clipboard and doesn't record a copy", async () => {
    const user = userEvent.setup();
    stubClipboard(() => Promise.reject(new Error("denied")));
    render(<CopyButton reportId={reportId} format="slack" getText={() => "text"} />);

    await user.click(screen.getByRole("button", { name: "Copy Slack message" }));

    expect(await screen.findByText(/blocked copying/)).toBeInTheDocument();
    expect(actions.markReportCopiedAction).not.toHaveBeenCalled();
  });
});
