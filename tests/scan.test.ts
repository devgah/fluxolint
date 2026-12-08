import { describe, expect, it } from "vitest";
import path from "node:path";
import { scanFile, scanPath } from "../src/scan.js";

const examples = path.resolve(import.meta.dirname, "../examples/flows");

describe("scanFile", () => {
  it("reports issues in bad-flow.json", async () => {
    const result = await scanFile(path.join(examples, "bad-flow.json"));
    const ruleIds = result.findings.map((f) => f.ruleId);
    expect(ruleIds).toContain("no-hardcoded-secrets");
    expect(ruleIds).toContain("default-action-name");
    expect(ruleIds).toContain("missing-error-handling");
    expect(ruleIds).toContain("foreach-missing-concurrency");
    expect(ruleIds).toContain("http-no-retry-policy");
    expect(result.stats.errors).toBeGreaterThan(0);
  });

  it("reports no errors for good-flow.json", async () => {
    const result = await scanFile(path.join(examples, "good-flow.json"));
    expect(result.stats.errors).toBe(0);
    // good flow should have no warnings from our current rules
    expect(result.stats.warnings).toBe(0);
  });
});

describe("scanPath", () => {
  it("scans a directory and totals findings", async () => {
    const report = await scanPath(examples);
    expect(report.totals.files).toBe(2);
    expect(report.totals.findings).toBeGreaterThan(0);
    expect(report.totals.errors).toBeGreaterThan(0);
  });
});
