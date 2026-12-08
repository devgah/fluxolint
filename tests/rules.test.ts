import { describe, expect, it } from "vitest";
import { parseFlowDefinition } from "../src/parser.js";
import { hardcodedSecretsRule } from "../src/rules/hardcoded-secrets.js";
import { defaultActionNamesRule } from "../src/rules/default-action-names.js";
import { missingErrorHandlingRule } from "../src/rules/missing-error-handling.js";
import { foreachConcurrencyRule } from "../src/rules/foreach-concurrency.js";
import { httpNoRetryRule } from "../src/rules/http-no-retry.js";
import { scopeNoCatchRule } from "../src/rules/scope-no-catch.js";

function ctx(actions: Record<string, unknown>, triggers: Record<string, unknown> = { manual: { type: "Request", inputs: {} } }) {
  return parseFlowDefinition({ definition: { triggers, actions } }, "test.json");
}

describe("no-hardcoded-secrets", () => {
  it("flags bearer tokens and api keys", () => {
    const findings = hardcodedSecretsRule.check(
      ctx({
        Call_API: {
          type: "Http",
          runAfter: {},
          inputs: { uri: "https://api.example.com", headers: { Authorization: "Bearer abcdefghijklmnopqrstuvwxyz123456" } },
        },
      }),
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe("no-hardcoded-secrets");
  });

  it("ignores expressions", () => {
    const findings = hardcodedSecretsRule.check(
      ctx({
        Call_API: {
          type: "Http",
          runAfter: {},
          inputs: { headers: { Authorization: "@{parameters('token')}" } },
        },
      }),
    );
    expect(findings).toHaveLength(0);
  });
});

describe("default-action-name", () => {
  it("flags default names", () => {
    const findings = defaultActionNamesRule.check(
      ctx({ Compose: { type: "Compose", inputs: "x", runAfter: {} }, Get_customer_record: { type: "Compose", inputs: "x", runAfter: {} } }),
    );
    expect(findings.map((f) => f.action)).toEqual(["Compose"]);
  });
});

describe("missing-error-handling", () => {
  it("flags risky action without failure path", () => {
    const findings = missingErrorHandlingRule.check(
      ctx({ Get_orders: { type: "Http", inputs: { method: "GET", uri: "https://example.com" }, runAfter: {} } }),
    );
    expect(findings).toHaveLength(1);
  });

  it("accepts action with failure handler", () => {
    const findings = missingErrorHandlingRule.check(
      ctx({
        Get_orders: { type: "Http", inputs: { method: "GET", uri: "https://example.com" }, runAfter: {} },
        Handle_failure: { type: "Compose", inputs: "err", runAfter: { Get_orders: ["Failed", "TimedOut"] } },
      }),
    );
    expect(findings).toHaveLength(0);
  });
});

describe("foreach-missing-concurrency", () => {
  it("flags foreach without repetitions", () => {
    const findings = foreachConcurrencyRule.check(
      ctx({ Apply_to_each_order: { type: "Foreach", foreach: "@body('x')", actions: {}, runAfter: {} } }),
    );
    expect(findings).toHaveLength(1);
  });

  it("accepts explicit concurrency", () => {
    const findings = foreachConcurrencyRule.check(
      ctx({
        Apply_to_each_order: {
          type: "Foreach",
          foreach: "@body('x')",
          runtimeConfiguration: { concurrency: { repetitions: 1 } },
          actions: {},
          runAfter: {},
        },
      }),
    );
    expect(findings).toHaveLength(0);
  });
});

describe("http-no-retry-policy", () => {
  it("flags http without retryPolicy", () => {
    const findings = httpNoRetryRule.check(ctx({ Get_data: { type: "Http", inputs: { method: "GET", uri: "https://x" }, runAfter: {} } }));
    expect(findings).toHaveLength(1);
  });
});

describe("scope-without-catch", () => {
  it("flags top-level scope with no catch", () => {
    const findings = scopeNoCatchRule.check(ctx({ Try_it: { type: "Scope", actions: {}, runAfter: {} } }));
    expect(findings).toHaveLength(1);
  });

  it("accepts scope followed by catch scope", () => {
    const findings = scopeNoCatchRule.check(
      ctx({
        Try_it: { type: "Scope", actions: {}, runAfter: {} },
        Catch_it: { type: "Scope", actions: {}, runAfter: { Try_it: ["Failed", "TimedOut", "Skipped"] } },
      }),
    );
    expect(findings).toHaveLength(0);
  });
});
