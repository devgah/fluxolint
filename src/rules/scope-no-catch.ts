import type { Finding, Rule } from "../types.js";

function hasFailureHandler(ctxActions: import("../types.js").FlowAction[], actionName: string): boolean {
  return ctxActions.some((a) => {
    const statuses = a.runAfter[actionName];
    if (!statuses) return false;
    return statuses.some((s) => s === "Failed" || s === "TimedOut" || s === "Skipped");
  });
}

function isCatchScope(action: import("../types.js").FlowAction): boolean {
  // Um Scope que roda após outro em falha/timeout/skipped é ele próprio um catch.
  return Object.values(action.runAfter).some((statuses) =>
    statuses.some((s) => s === "Failed" || s === "TimedOut" || s === "Skipped"),
  );
}

export const scopeNoCatchRule: Rule = {
  id: "scope-without-catch",
  severity: "warning",
  description: "Sinaliza Scopes de topo sem um Scope de captura para falhas.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (action.type !== "Scope") continue;
      // Apenas scopes de topo (scopes aninhados costumam ser estruturais).
      if (action.parent) continue;
      // Um scope que já é catch não precisa de outro catch.
      if (isCatchScope(action)) continue;
      if (hasFailureHandler(ctx.actions, action.name)) continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `O Scope de topo "${action.name}" não tem um handler de captura.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Adicione um Scope complementar que rode após este Scope em Failed, TimedOut ou Skipped. Esse padrão try/catch torna falhas observáveis e evita execuções parciais silenciosas.",
      });
    }
    return findings;
  },
};
