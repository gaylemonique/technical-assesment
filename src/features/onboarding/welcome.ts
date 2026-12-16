/**
 * The welcome screen opens every visit. "/" shows it until the session is
 * marked as welcomed, which the proxy does as soon as the user moves past it
 * (a welcome button, or any other page); from then on "/" is the report form.
 */

/** Session cookie (no expiry): cleared when the browser closes, so each new visit is welcomed again. */
export const WELCOME_COOKIE = "weekwrap-welcome-seen";

export const WELCOME_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
} as const;

/** The logo links here: the welcome screen, on demand, at any point in a visit. */
export const WELCOME_HREF = "/?welcome";

export function shouldShowWelcome({
  welcomedThisSession,
  startParam,
  welcomeParam,
}: {
  /** The session cookie was already set before this request. */
  welcomedThisSession: boolean;
  /** `?start` is how the welcome screen's buttons go straight to the form. */
  startParam: string | string[] | undefined;
  /** `?welcome` (the logo) asks for the welcome screen explicitly. */
  welcomeParam?: string | string[] | undefined;
}): boolean {
  if (welcomeParam !== undefined) return true;
  return !welcomedThisSession && startParam === undefined;
}
