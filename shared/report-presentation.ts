/** Presentation only: does not change scores, formulas, stored answers, or API fields. */
export function assessmentFocus(scores: {
  captureScore: { score: number };
  convertScore: { score: number };
  compoundScore: { score: number };
}) {
  const areas = [
    { score: scores.captureScore.score, title: "Responding to new inquiries", description: "Review how inquiries arrive, who responds, and how requests reach the right person." },
    { score: scores.convertScore.score, title: "Follow-up and booking", description: "Review unanswered inquiries, open quotes, scheduling, and the next step for each customer." },
    { score: scores.compoundScore.score, title: "Customer feedback and repeat business", description: "Review how you request honest feedback and whether relevant follow-up with past customers is appropriate." },
  ];
  return [...areas].sort((a, b) => a.score - b.score)[0];
}

/** Presentation only: retain all numeric results and legacy contracts, withdraw unverified outcome claims. */
export function assessmentNarrative<T extends {
  captureScore: { score: number; blindspots: string[] };
  convertScore: { score: number; blindspots: string[] };
  compoundScore: { score: number; blindspots: string[] };
  blindspots: string[];
  actionPlan: { quickWins: string[]; supportingActions: string[] };
}>(result: T): T {
  const capture = 'Review missed inquiries, response times, and coverage using actual records.';
  const convert = 'Review follow-up, booking handoffs, and no-shows. Check permission before automated outreach.';
  const compound = 'Request honest feedback without filtering by sentiment. Measure outcomes using actual records.';
  return {
    ...result,
    captureScore: { ...result.captureScore, blindspots: [capture] },
    convertScore: { ...result.convertScore, blindspots: [convert] },
    compoundScore: { ...result.compoundScore, blindspots: [compound] },
    blindspots: [capture, convert, compound],
    actionPlan: {
      quickWins: [
        `Start by reviewing ${assessmentFocus(result).title.toLowerCase()} against your actual records.`,
        'Map one customer journey and identify where a person needs to take over.',
        'Agree on scope, permissions, and a measurable success criterion before activation.',
      ],
      supportingActions: [
        'Check existing tools and integrations before committing to a change.',
        'Test with clearly labeled test data before allowing customer-facing automation.',
        'Compare observed outcomes with a baseline; do not treat model estimates as achieved revenue.',
      ],
    },
  };
}
