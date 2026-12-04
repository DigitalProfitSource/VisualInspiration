import { useEffect } from "react";
import { publicPageDestination, MAIN_SITE_ORIGIN } from "@shared/public-routes";

/** Defensive fallback for client-side navigation; the server redirects normal requests. */
export default function PublicPageRedirect() {
  const destination = publicPageDestination(window.location.pathname, window.location.search)
    ?? `${MAIN_SITE_ORIGIN}/`;
  useEffect(() => { window.location.replace(destination); }, [destination]);
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
      <div className="max-w-md space-y-4">
        <h1 className="text-2xl font-heading">Continue to SimpleSequence</h1>
        <p>Our services and pricing are on the main website.</p>
        <a href={destination} className="text-cyan-400 underline">Continue to the main website</a>
      </div>
    </main>
  );
}
