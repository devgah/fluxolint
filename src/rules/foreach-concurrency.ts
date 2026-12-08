import type { Finding, Rule } from "../types.js";

export const foreachConcurrencyRule: Rule = {
  id: "foreach-missing-concurrency",
  severity: "info",
  description: "Sinaliza loops Foreach sem configuração explícita de concorrência.",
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
        message: `O loop Foreach "${action.name}" não tem configuração explícita de concorrência.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Defina runtimeConfiguration.concurrency.repetitions explicitamente. Use 1 quando a ordem importa ou o sistema de destino é sensível a paralelismo; use um valor maior só quando as operações forem seguras em paralelo.",
      });
    }
    return findings;
  },
};
