const answers = [
  {
    text: "You can request a refund within 30 days.",
    sources: ["refund-policy.pdf"],
  },
  {
    text: "Shipping is free.",
    sources: [""],
  },
  {
    text: "You can cancel your subscription anytime.",
    sources: ["", "subscription-policy.pdf"],
  },
];

function hasSource(sources: string[]): boolean {
  return sources.some((source) => source.trim().length > 0);
}

for (const answer of answers) {
  const res = hasSource(answer.sources);
  console.log(res ? "PASS: source present" : "FAIL: source missing");
}
