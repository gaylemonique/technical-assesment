import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// `server-only` throws outside a React Server environment; tests import server modules directly.
vi.mock("server-only", () => ({}));

// Testing Library only auto-cleans when Vitest globals are on; they're off here.
afterEach(() => {
  cleanup();
});
