import type { Finding, Rule } from "../types.js";

const SECRET_KEY = /(secret|password|passwd|pwd|api[-_]?key|apikey|token|authorization|auth|connection[-_]?string|client[-_]?secret|access[-_]?key|private[-_]?key|sas)/i;
const SECRET_VALUE = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/i,
  /Basic\s+[A-Za-z0-9+/]+=*/i,
  /(?:^|[^A-Za-z0-9])(AKIA|ASIA)[A-Z0-9]{16}(?:[^A-Za-z0-9]|$)/,
  /(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}/,
  /sk-[A-Za-z0-9]{16,}/,
  /https?:\/\/[^@\s"']+:[^@\s"']+@/i,
];

function collectStrings(value: unknown, path: string, out: Array<{ path: string; value: string }>): void {
  if (typeof value === "string") {
    out.push({ path, value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => collectStrings(v, `${path}[${i}]`, out));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      collectStrings(v, `${path}.${k}`, out);
    }
  }
}

function looksLikeSecretKey(path: string): boolean {
  const last = path.split(".").pop() ?? path;
  return SECRET_KEY.test(last);
}

function looksLikeSecretValue(value: string): boolean {
  if (value.length < 8) return false;
  return SECRET_VALUE.some((r) => r.test(value));
}

function isExpression(value: string): boolean {
  return value.startsWith("@{") || value.startsWith("@");
}

export const hardcodedSecretsRule: Rule = {
  id: "no-hardcoded-secrets",
  severity: "error",
  description: "Detects hardcoded secrets, tokens, and credentials in action inputs.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      const strings: Array<{ path: string; value: string }> = [];
      collectStrings(action.inputs, action.path + ".inputs", strings);
      for (const entry of strings) {
        const keyMatch = looksLikeSecretKey(entry.path);
        const valueMatch = looksLikeSecretValue(entry.value);
        if (!keyMatch && !valueMatch) continue;
        // Ignore expressions referencing secure parameters or variables.
        if (keyMatch && isExpression(entry.value)) continue;
        // Avoid flagging harmless short values for key-only matches.
        if (keyMatch && !valueMatch && entry.value.length < 6) continue;
        findings.push({
          ruleId: this.id,
          severity: this.severity,
          message: `Possible hardcoded secret in "${action.name}" (${entry.path}).`,
          action: action.name,
          path: entry.path,
          suggestion:
            "Move the value to a secure parameter, environment variable, Key Vault, or a connection reference. Never store credentials in the flow definition.",
        });
        break; // one finding per action keeps noise down
      }
    }
    return findings;
  },
};
