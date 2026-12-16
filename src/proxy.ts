import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps the Supabase sign-in session fresh on each page request. Does nothing when sign-in
 * isn't set up on this build.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });
  // Refreshes the session if it has expired. Must run before any page reads the user.
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    // Pages only: skip static files, images, icons, the manifest, the service worker and hooks.
    "/((?!_next/static|_next/image|icons/|illustrations/|favicon|icon.png|apple-icon.png|manifest.webmanifest|sw.js|api/hooks).*)",
  ],
};
