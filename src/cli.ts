#!/usr/bin/env node
import { Command } from "commander";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import pc from "picocolors";
import { scanPath } from "./scan.js";
import { formatReport } from "./report.js";

const program = new Command();

program
  .name("fluxolint")
  .description("Analisador estático para definições de fluxo do Power Automate.")
  .version("0.1.0");

program
  .command("scan")
  .description("Analisa um arquivo JSON de fluxo ou um diretório com fluxos")
  .argument("<caminho>", "arquivo ou diretório para analisar")
  .option("-f, --format <formato>", "formato de saída: text, json, markdown", "text")
  .option("-o, --out <arquivo>", "grava o relatório em um arquivo")
  .option("--strict", "retorna código 1 também em avisos (padrão: só erros)", false)
  .action(async (target: string, opts: { format: string; out?: string; strict: boolean }) => {
    const format = opts.format as "text" | "json" | "markdown";
    if (!["text", "json", "markdown"].includes(format)) {
      console.error(pc.red(`Formato desconhecido: ${opts.format}. Use text, json ou markdown.`));
      process.exitCode = 2;
      return;
    }
    const report = await scanPath(path.resolve(target));
    const output = formatReport(report, format, process.cwd());

    if (opts.out) {
      const outPath = path.resolve(opts.out);
      await mkdir(path.dirname(outPath), { recursive: true });
      await writeFile(outPath, output, "utf8");
      console.log(pc.dim(`Relatório gravado em ${outPath}`));
    } else {
      console.log(output);
    }

    const hasErrors = report.totals.errors > 0;
    const hasWarnings = report.totals.warnings > 0;
    if (hasErrors || (opts.strict && hasWarnings)) {
      process.exitCode = 1;
    }
  });

program
  .command("demo")
  .description("Analisa os fluxos de exemplo incluídos no projeto")
  .action(async () => {
    const target = path.resolve(process.cwd(), "examples/flows");
    const report = await scanPath(target);
    console.log(formatReport(report, "text", process.cwd()));
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(pc.red(err instanceof Error ? err.message : String(err)));
  process.exitCode = 2;
});
