import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import PublicPageRedirect from "@/components/public-page-redirect";
import Assessment from "@/pages/assessment";
import Results from "@/pages/results";

function Router() {
  return (
    <Switch>
      <Route path="/assessment" component={Assessment} />
      <Route path="/results" component={Results} />
      <Route path="/" component={PublicPageRedirect} />
      <Route path="/solutions" component={PublicPageRedirect} />
      <Route path="/industries" component={PublicPageRedirect} />
      <Route path="/process" component={PublicPageRedirect} />
      <Route path="/offers" component={PublicPageRedirect} />
      <Route path="/pricing" component={PublicPageRedirect} />
      <Route path="/deployment" component={PublicPageRedirect} />
      <Route path="/blog" component={PublicPageRedirect} />
      <Route path="/blog/:slug" component={PublicPageRedirect} />
      <Route path="/book" component={PublicPageRedirect} />
      <Route path="/privacy" component={PublicPageRedirect} />
      <Route path="/privacy-policy" component={PublicPageRedirect} />
      <Route path="/terms" component={PublicPageRedirect} />
      <Route path="/contact" component={PublicPageRedirect} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded focus:bg-white focus:px-4 focus:py-3 focus:text-black">Skip to main content</a>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
