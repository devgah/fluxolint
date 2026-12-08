import pc from "picocolors";
import path from "node:path";
import type { ScanReport, ScanResult, Severity } from "./types.js";

function icon(severity: Severity): string {
  if (severity === "error") return pc.red("✖");
  if (severity === "warning") return pc.yellow("▲");
  return pc.blue("ℹ");
}

function label(severity: Severity): string {
  if (severity === "error") return pc.red("error");
  if (severity === "warning") return pc.yellow("warning");
  return pc.blue("info");
}

export function formatText(report: ScanReport, cwd = process.cwd()): string {
  const lines: string[] = [];
  for (const result of report.results) {
    const rel = path.relative(cwd, result.file) || result.file;
    if (result.findings.length === 0) {
      lines.push(pc.green("✔") + " " + pc.dim(rel) + pc.dim(` (${result.stats.actions} actions)`));
      continue;
    }
    lines.push("");
    lines.push(pc.underline(rel) + pc.dim(` (${result.stats.actions} actions, ${result.stats.triggers} triggers)`));
    for (const f of result.findings) {
      const where = f.action ? pc.cyan(f.action) : pc.dim("flow");
      lines.push(`  ${icon(f.severity)} ${label(f.severity)} ${pc.dim(f.ruleId)} ${where}`);
      lines.push(`    ${f.message}`);
      lines.push(pc.dim(`    fix: ${f.suggestion}`));
    }
  }
  lines.push("");
  const { totals } = report;
  const summary = `${totals.files} file(s), ${totals.actions} action(s), ${totals.findings} finding(s) (${totals.errors} errors, ${totals.warnings} warnings, ${totals.infos} infos)`;
  lines.push(totals.errors > 0 ? pc.red(summary) : totals.warnings > 0 ? pc.yellow(summary) : pc.green(summary));
  return lines.join("\n");
}

export function formatJson(report: ScanReport): string {
  return JSON.stringify(report, null, 2);
}

export function formatMarkdown(report: ScanReport, cwd = process.cwd()): string {
  const lines: string[] = [];
  lines.push("# Fluxolint report");
  lines.push("");
  lines.push(
    `Scanned **${report.totals.files}** file(s), **${report.totals.actions}** action(s). ` +
      `Findings: **${report.totals.findings}** (${report.totals.errors} errors, ${report.totals.warnings} warnings, ${report.totals.infos} infos).`,
  );
  lines.push("");
  for (const result of report.results) {
    const rel = path.relative(cwd, result.file) || result.file;
    lines.push(`## ${rel}`);
    lines.push("");
    lines.push(`- Actions: ${result.stats.actions}`);
    lines.push(`- Triggers: ${result.stats.triggers}`);
    lines.push(`- Findings: ${result.findings.length}`);
    lines.push("");
    if (result.findings.length === 0) {
      lines.push("No issues found.");
      lines.push("");
      continue;
    }
    lines.push("| Severity | Rule | Action | Message | Suggested fix |");
    lines.push("|---|---|---|---|---|");
    for (const f of result.findings) {
      const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(
        `| ${f.severity} | ${esc(f.ruleId)} | ${esc(f.action ?? "-")} | ${esc(f.message)} | ${esc(f.suggestion)} |`,
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function formatReport(report: ScanReport, format: "text" | "json" | "markdown", cwd = process.cwd()): string {
  if (format === "json") return formatJson(report);
  if (format === "markdown") return formatMarkdown(report, cwd);
  return formatText(report, cwd);
}
