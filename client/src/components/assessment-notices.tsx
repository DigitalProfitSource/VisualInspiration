export function AssessmentNotices() {
  return (
    <nav aria-label="Assessment policies and contact" className="relative z-10 flex flex-wrap justify-center gap-x-5 gap-y-2 px-6 py-6 text-sm text-slate-400">
      <a className="underline underline-offset-4 hover:text-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400" href="https://simplesequence.ai/privacy">Privacy Policy</a>
      <a className="underline underline-offset-4 hover:text-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400" href="https://simplesequence.ai/terms">Terms of Service</a>
      <a className="underline underline-offset-4 hover:text-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400" href="mailto:hello@simplesequence.ai">hello@simplesequence.ai</a>
    </nav>
  );
}
