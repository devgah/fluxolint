import type { Finding, Rule } from "../types.js";

export const httpNoRetryRule: Rule = {
  id: "http-no-retry-policy",
  severity: "info",
  description: "Flags HTTP actions without an explicit retry policy.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (action.type !== "Http") continue;
      const inputs = action.raw.inputs;
      const hasRetry =
        inputs && typeof inputs === "object" && "retryPolicy" in (inputs as Record<string, unknown>);
      if (hasRetry) continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `HTTP action "${action.name}" has no explicit retry policy.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Define inputs.retryPolicy (for example type 'exponential' with a bounded count/interval) or explicitly set type 'none' when retries are unsafe. Making the choice explicit prevents accidental duplicate calls or silent overload.",
      });
    }
    return findings;
  },
};
