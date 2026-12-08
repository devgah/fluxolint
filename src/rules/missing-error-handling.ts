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
  description: "Warns when risky actions have no failure/timeout path.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (!RISKY_TYPES.has(action.type)) continue;
      if (hasFailureHandler(ctx.actions, action.name)) continue;
      if (isProtectedByAncestor(action.name, ctx.actions)) continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `Risky action "${action.name}" (${action.type}) has no failure or timeout handling.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Add a parallel branch or a following action configured to run after Failed, TimedOut, or Skipped; or wrap the action in a Scope and add a catch Scope that handles those statuses.",
      });
    }
    return findings;
  },
};
