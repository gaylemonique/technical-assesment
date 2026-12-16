import type { NextRequest } from "next/server";

import { WELCOME_COOKIE, WELCOME_COOKIE_OPTIONS } from "@/features/onboarding/welcome";
import { updateSession } from "@/lib/supabase/session";

export async function proxy(request: NextRequest) {
  const response = await updateSession(request);

  // Mark the visit as welcomed once the user moves past the welcome screen:
  // any request except a plain "/" (a welcome button's "/?start", another
  // page, or a prefetch of one). Not on "/" itself, because Next hands
  // cookies set here to the page being rendered, which would hide the welcome
  // screen on the very request meant to show it.
  const onWelcomeScreen =
    request.nextUrl.pathname === "/" && !request.nextUrl.searchParams.has("start");
  if (!onWelcomeScreen && !request.cookies.has(WELCOME_COOKIE)) {
    response.cookies.set(WELCOME_COOKIE, "1", {
      ...WELCOME_COOKIE_OPTIONS,
      secure: request.nextUrl.protocol === "https:",
    });
  }

  return response;
}

export const config = {
  matcher: [
    // Every path except static assets and image optimization.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
