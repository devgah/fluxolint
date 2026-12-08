import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { loadFlowFile, parseFlowDefinition } from "./parser.js";
import { rules } from "./rules/index.js";
import type { FlowContext, Rule, ScanReport, ScanResult } from "./types.js";

export interface ScanOptions {
  rules?: Rule[];
}

function resultFor(ctx: FlowContext, activeRules: Rule[]): ScanResult {
  const findings = activeRules.flatMap((r) => r.check(ctx));
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  const infos = findings.filter((f) => f.severity === "info").length;
  return {
    file: ctx.filePath,
    findings,
    stats: {
      actions: ctx.actions.length,
      triggers: ctx.triggers.length,
      errors,
      warnings,
      infos,
    },
  };
}

export function scanDefinition(raw: unknown, filePath = "<input>", options: ScanOptions = {}): ScanResult {
  const ctx = parseFlowDefinition(raw, filePath);
  return resultFor(ctx, options.rules ?? rules);
}

export async function scanFile(filePath: string, options: ScanOptions = {}): Promise<ScanResult> {
  const ctx = await loadFlowFile(filePath);
  return resultFor(ctx, options.rules ?? rules);
}

async function collectJsonFiles(target: string): Promise<string[]> {
  const s = await stat(target);
  if (s.isFile()) return [path.resolve(target)];
  if (!s.isDirectory()) return [];
  const entries = await readdir(target, { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) out.push(...(await collectJsonFiles(full)));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) out.push(full);
  }
  return out.sort();
}

export async function scanPath(target: string, options: ScanOptions = {}): Promise<ScanReport> {
  const files = await collectJsonFiles(target);
  const results: ScanResult[] = [];
  for (const file of files) {
    try {
      results.push(await scanFile(file, options));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      results.push({
        file,
        findings: [
          {
            ruleId: "parse-error",
            severity: "error",
            message: msg,
            suggestion: "Verifique se o arquivo é um JSON válido exportado de uma definição de fluxo do Power Automate.",
          },
        ],
        stats: { actions: 0, triggers: 0, errors: 1, warnings: 0, infos: 0 },
      });
    }
  }
  const totals = results.reduce(
    (acc, r) => {
      acc.files += 1;
      acc.actions += r.stats.actions;
      acc.triggers += r.stats.triggers;
      acc.findings += r.findings.length;
      acc.errors += r.stats.errors;
      acc.warnings += r.stats.warnings;
      acc.infos += r.stats.infos;
      return acc;
    },
    { files: 0, actions: 0, triggers: 0, findings: 0, errors: 0, warnings: 0, infos: 0 },
  );
  return { results, totals };
}
