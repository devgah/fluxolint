import type { Finding, Rule } from "../types.js";

const RISKY_TYPES = new Set([
  "Http",
  "HttpWebhook",
  "OpenApiConnection",
  "OpenApiConnectionWebhook",
  "ApiConnection",
  "ApiConnectionWebhook",
  "ApiManagement",
]);

function hasFailureHandler(ctxActions: import("../types.js").FlowAction[], actionName: string): boolean {
  return ctxActions.some((a) => {
    const statuses = a.runAfter[actionName];
    if (!statuses) return false;
    return statuses.some((s) => s === "Failed" || s === "TimedOut" || s === "Skipped");
  });
}

function isProtectedByAncestor(actionName: string, ctxActions: import("../types.js").FlowAction[]): boolean {
  let current = ctxActions.find((a) => a.name === actionName);
  const seen = new Set<string>();
  while (current?.parent) {
    if (seen.has(current.parent)) break;
    seen.add(current.parent);
    const parent = ctxActions.find((a) => a.name === current!.parent);
    if (!parent) break;
    if (hasFailureHandler(ctxActions, parent.name)) return true;
    current = parent;
  }
  return false;
}

export const missingErrorHandlingRule: Rule = {
  id: "missing-error-handling",
  severity: "warning",
  description: "Avisa quando ações críticas não têm caminho para falha ou timeout.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (!RISKY_TYPES.has(action.type)) continue;
      if (hasFailureHandler(ctx.actions, action.name)) continue;
      if (isProtectedByAncestor(action.name, ctx.actions)) continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `A ação crítica "${action.name}" (${action.type}) não tem tratamento para falha ou timeout.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Adicione uma ramificação paralela ou uma ação seguinte configurada para rodar após Failed, TimedOut ou Skipped; ou envolva a ação em um Scope e crie um Scope de captura para esses status.",
      });
    }
    return findings;
  },
};
