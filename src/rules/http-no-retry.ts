import type { Finding, Rule } from "../types.js";

export const httpNoRetryRule: Rule = {
  id: "http-no-retry-policy",
  severity: "info",
  description: "Sinaliza ações HTTP sem política de retry explícita.",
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
        message: `A ação HTTP "${action.name}" não tem política de retry explícita.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Defina inputs.retryPolicy (por exemplo type 'exponential' com contagem/intervalo limitados) ou defina explicitamente type 'none' quando repetir não for seguro. Deixar a escolha explícita evita chamadas duplicadas ou sobrecarga silenciosa.",
      });
    }
    return findings;
  },
};
