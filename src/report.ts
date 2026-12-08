import pc from "picocolors";
import path from "node:path";
import type { ScanReport, Severity } from "./types.js";

function icon(severity: Severity): string {
  if (severity === "error") return pc.red("✖");
  if (severity === "warning") return pc.yellow("▲");
  return pc.blue("ℹ");
}

function label(severity: Severity): string {
  if (severity === "error") return pc.red("erro");
  if (severity === "warning") return pc.yellow("aviso");
  return pc.blue("info");
}

function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

export function formatText(report: ScanReport, cwd = process.cwd()): string {
  const lines: string[] = [];
  for (const result of report.results) {
    const rel = path.relative(cwd, result.file) || result.file;
    if (result.findings.length === 0) {
      lines.push(pc.green("✔") + " " + pc.dim(rel) + pc.dim(` (${plural(result.stats.actions, "ação", "ações")})`));
      continue;
    }
    lines.push("");
    lines.push(
      pc.underline(rel) +
        pc.dim(` (${plural(result.stats.actions, "ação", "ações")}, ${plural(result.stats.triggers, "gatilho", "gatilhos")})`),
    );
    for (const f of result.findings) {
      const where = f.action ? pc.cyan(f.action) : pc.dim("fluxo");
      lines.push(`  ${icon(f.severity)} ${label(f.severity)} ${pc.dim(f.ruleId)} ${where}`);
      lines.push(`    ${f.message}`);
      lines.push(pc.dim(`    correção: ${f.suggestion}`));
    }
  }
  lines.push("");
  const { totals } = report;
  const summary =
    `${plural(totals.files, "arquivo", "arquivos")}, ${plural(totals.actions, "ação", "ações")}, ` +
    `${plural(totals.findings, "achado", "achados")} (${plural(totals.errors, "erro", "erros")}, ` +
    `${plural(totals.warnings, "aviso", "avisos")}, ${plural(totals.infos, "info", "infos")})`;
  lines.push(totals.errors > 0 ? pc.red(summary) : totals.warnings > 0 ? pc.yellow(summary) : pc.green(summary));
  return lines.join("\n");
}

export function formatJson(report: ScanReport): string {
  return JSON.stringify(report, null, 2);
}

export function formatMarkdown(report: ScanReport, cwd = process.cwd()): string {
  const lines: string[] = [];
  lines.push("# Relatório Fluxolint");
  lines.push("");
  lines.push(
    `Analisados **${plural(report.totals.files, "arquivo", "arquivos")}**, ` +
      `**${plural(report.totals.actions, "ação", "ações")}**. ` +
      `Achados: **${report.totals.findings}** (${plural(report.totals.errors, "erro", "erros")}, ` +
      `${plural(report.totals.warnings, "aviso", "avisos")}, ${plural(report.totals.infos, "info", "infos")}).`,
  );
  lines.push("");
  for (const result of report.results) {
    const rel = path.relative(cwd, result.file) || result.file;
    lines.push(`## ${rel}`);
    lines.push("");
    lines.push(`- Ações: ${result.stats.actions}`);
    lines.push(`- Gatilhos: ${result.stats.triggers}`);
    lines.push(`- Achados: ${result.findings.length}`);
    lines.push("");
    if (result.findings.length === 0) {
      lines.push("Nenhum problema encontrado.");
      lines.push("");
      continue;
    }
    lines.push("| Severidade | Regra | Ação | Mensagem | Correção sugerida |");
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
