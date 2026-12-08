import type { Finding, Rule } from "../types.js";

export const foreachConcurrencyRule: Rule = {
  id: "foreach-missing-concurrency",
  severity: "info",
  description: "Flags Foreach loops that do not declare a concurrency setting.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (action.type !== "Foreach") continue;
      const runtime = (action.raw.runtimeConfiguration ?? {}) as Record<string, unknown>;
      const concurrency = (runtime.concurrency ?? {}) as Record<string, unknown>;
      if (typeof concurrency.repetitions === "number") continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `Foreach "${action.name}" has no explicit concurrency setting.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Set runtimeConfiguration.concurrency.repetitions explicitly. Use 1 when order matters or the downstream system is sensitive to parallelism; use a higher value only when the operations are safe to run in parallel.",
      });
    }
    return findings;
  },
};
