import { readFile } from "node:fs/promises";
import path from "node:path";
import type { FlowAction, FlowContext, FlowTrigger } from "./types.js";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getDefinition(raw: unknown): Record<string, unknown> {
  if (!isRecord(raw)) throw new Error("A definição do fluxo precisa ser um objeto JSON.");
  // Fluxo exportado: { properties: { definition: {...}, connectionReferences: {...} } }
  if (isRecord(raw.properties) && isRecord(raw.properties.definition)) {
    return raw.properties.definition;
  }
  // Definição direta: { definition: { ... } }
  if (isRecord(raw.definition) && (isRecord(raw.definition.actions) || isRecord(raw.definition.triggers))) {
    return raw.definition;
  }
  // Definição raiz: { triggers: {...}, actions: {...} }
  if (isRecord(raw.triggers) || isRecord(raw.actions)) {
    return raw;
  }
  throw new Error("Não foi possível encontrar uma definição de fluxo do Power Automate (esperado properties.definition, definition ou um objeto com triggers/actions).");
}

function getConnectionReferences(raw: unknown): Record<string, unknown> {
  if (!isRecord(raw)) return {};
  if (isRecord(raw.properties) && isRecord(raw.properties.connectionReferences)) {
    return raw.properties.connectionReferences;
  }
  if (isRecord(raw.connectionReferences)) return raw.connectionReferences;
  return {};
}

function parseTriggers(def: Record<string, unknown>): FlowTrigger[] {
  const triggers = isRecord(def.triggers) ? def.triggers : {};
  return Object.entries(triggers).map(([name, value]) => {
    const raw = isRecord(value) ? value : {};
    return {
      name,
      type: typeof raw.type === "string" ? raw.type : "unknown",
      raw,
    };
  });
}

function walkActions(
  actions: Record<string, unknown>,
  basePath: string,
  parent?: string,
): FlowAction[] {
  const out: FlowAction[] = [];
  for (const [name, value] of Object.entries(actions)) {
    if (!isRecord(value)) continue;
    const actionPath = `${basePath}.${name}`;
    const runAfter = isRecord(value.runAfter)
      ? Object.fromEntries(
          Object.entries(value.runAfter).map(([k, v]) => [
            k,
            Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [],
          ]),
        )
      : {};
    const action: FlowAction = {
      name,
      type: typeof value.type === "string" ? value.type : "unknown",
      runAfter,
      inputs: value.inputs,
      raw: value,
      path: actionPath,
      parent,
    };
    out.push(action);

    // Nested actions: Scope, Foreach, If (then/else), Switch cases/default, Until
    if (isRecord(value.actions)) {
      out.push(...walkActions(value.actions, `${actionPath}.actions`, name));
    }
    if (isRecord(value.else) && isRecord(value.else.actions)) {
      out.push(...walkActions(value.else.actions as Record<string, unknown>, `${actionPath}.else.actions`, name));
    }
    if (isRecord(value.cases)) {
      for (const [caseName, caseValue] of Object.entries(value.cases)) {
        if (isRecord(caseValue) && isRecord(caseValue.actions)) {
          out.push(
            ...walkActions(
              caseValue.actions as Record<string, unknown>,
              `${actionPath}.cases.${caseName}.actions`,
              name,
            ),
          );
        }
      }
    }
    if (isRecord(value.default) && isRecord(value.default.actions)) {
      out.push(...walkActions(value.default.actions as Record<string, unknown>, `${actionPath}.default.actions`, name));
    }
  }
  return out;
}

export function parseFlowDefinition(raw: unknown, filePath = "<input>"): FlowContext {
  const definition = getDefinition(raw);
  const actionsRoot = isRecord(definition.actions) ? definition.actions : {};
  return {
    filePath,
    definition,
    triggers: parseTriggers(definition),
    actions: walkActions(actionsRoot, "actions"),
    connectionReferences: getConnectionReferences(raw),
    raw,
  };
}

export async function loadFlowFile(filePath: string): Promise<FlowContext> {
  const abs = path.resolve(filePath);
  const text = await readFile(abs, "utf8");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`JSON inválido em ${filePath}: ${msg}`);
  }
  return parseFlowDefinition(raw, abs);
}
