const answer = {
  text: "You can request a refund within 30 days.",
  sources: [],
};

const hasSource = answer.sources.length > 0;

console.log(hasSource ? "PASS: source present" : "FAIL: source missing");
