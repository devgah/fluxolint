import { describe, expect, it } from "vitest";
import { parseFlowDefinition } from "../src/parser.js";

const sample = {
  properties: {
    definition: {
      triggers: { manual: { type: "Request", kind: "Http", inputs: {} } },
      actions: {
        Scope_1: {
          type: "Scope",
          runAfter: {},
          actions: {
            HTTP_1: { type: "Http", inputs: { method: "GET", uri: "https://example.com" }, runAfter: {} },
          },
        },
      },
    },
    connectionReferences: { shared_sharepointonline: { connectionName: "shared_sharepointonline" } },
  },
};

describe("parseFlowDefinition", () => {
  it("parses triggers, actions and nested actions", () => {
    const ctx = parseFlowDefinition(sample, "sample.json");
    expect(ctx.triggers).toHaveLength(1);
    expect(ctx.triggers[0].name).toBe("manual");
    expect(ctx.actions.map((a) => a.name)).toEqual(["Scope_1", "HTTP_1"]);
    expect(ctx.actions.find((a) => a.name === "HTTP_1")?.parent).toBe("Scope_1");
    expect(Object.keys(ctx.connectionReferences)).toEqual(["shared_sharepointonline"]);
  });

  it("accepts a bare definition", () => {
    const ctx = parseFlowDefinition({ triggers: {}, actions: { A: { type: "Compose", inputs: "x", runAfter: {} } } });
    expect(ctx.actions).toHaveLength(1);
  });

  it("throws on invalid input", () => {
    expect(() => parseFlowDefinition({})).toThrow(/Não foi possível encontrar/);
  });
});
