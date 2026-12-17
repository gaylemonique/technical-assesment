import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Newsreader, Schibsted_Grotesk } from "next/font/google";

import { SiteHeader } from "@/components/layout/site-header";
import { DISPLAY_SCRIPT } from "@/features/settings/display";

import "./globals.css";

// Variable font (one file for every weight), so headings and labels can use
// in-between weights without extra downloads.
const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

// Anything meant to be read: page titles and the report the client receives.
// The optical-size axis gives headlines finer detail and body text sturdier strokes.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

// Raw notes, exactly as typed (the yellow pad).
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "Weekwrap",
    template: "%s | Weekwrap",
  },
  description:
    "For Filipino virtual assistants supporting US founders and small businesses: turn messy notes into a client-ready EOW or EOD report, then copy it as an email or Slack message.",
  applicationName: "Weekwrap",
};

export const viewport: Viewport = {
  // Browser chrome follows the OS theme (a page-picked theme can't reach this tag).
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f0f1ec" },
    { media: "(prefers-color-scheme: dark)", color: "#10131b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the display script below sets data attributes on
    // <html> before React hydrates, so the server and client attributes differ.
    <html
      lang="en"
      className={`${schibsted.variable} ${newsreader.variable} ${plexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies saved text size, spacing and motion before first paint (see features/settings/display.ts). */}
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="focus-ring bg-accent text-accent-ink sr-only rounded-md px-3 py-2 font-medium focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-20 outline-none sm:px-8 sm:pt-12"
        >
          {children}
        </main>
      </body>
    </html>
  );
}
