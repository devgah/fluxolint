import type { Finding, Rule } from "../types.js";

function hasFailureHandler(ctxActions: import("../types.js").FlowAction[], actionName: string): boolean {
  return ctxActions.some((a) => {
    const statuses = a.runAfter[actionName];
    if (!statuses) return false;
    return statuses.some((s) => s === "Failed" || s === "TimedOut" || s === "Skipped");
  });
}

function isCatchScope(action: import("../types.js").FlowAction): boolean {
  // A scope that runs after something on failure/timeout/skipped is a catch handler itself.
  return Object.values(action.runAfter).some((statuses) =>
    statuses.some((s) => s === "Failed" || s === "TimedOut" || s === "Skipped"),
  );
}

export const scopeNoCatchRule: Rule = {
  id: "scope-without-catch",
  severity: "warning",
  description: "Flags top-level Scopes that are not followed by failure handling.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (action.type !== "Scope") continue;
      // Only top-level scopes (nested scopes are usually structural).
      if (action.parent) continue;
      // A scope that is itself a catch handler does not need its own catch.
      if (isCatchScope(action)) continue;
      if (hasFailureHandler(ctx.actions, action.name)) continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `Top-level Scope "${action.name}" has no catch handler.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Add a companion Scope that runs after this Scope on Failed, TimedOut, or Skipped. This try/catch pattern makes failures observable and prevents silent partial runs.",
      });
    }
    return findings;
  },
};
