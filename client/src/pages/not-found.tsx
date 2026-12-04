import { AssessmentNotices } from "@/components/assessment-notices";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <main id="main-content" tabIndex={-1} className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="max-w-md space-y-5">
          <p className="text-cyan-400">SimpleSequence</p>
          <h1 className="text-3xl font-heading">This page could not be found</h1>
          <p className="text-slate-400">Check the address, start a new assessment, or visit the main website.</p>
          <div className="flex flex-wrap gap-5">
            <a href="/assessment" className="text-cyan-400 underline">Start an assessment</a>
            <a href="https://simplesequence.ai/" className="text-cyan-400 underline">Main website</a>
          </div>
        </div>
      </main>
      <AssessmentNotices />
    </div>
  );
}
