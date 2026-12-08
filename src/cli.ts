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
  .description("Static analyzer for Power Automate flow definitions.")
  .version("0.1.0");

program
  .command("scan")
  .description("Scan a flow JSON file or a directory of flow JSON files")
  .argument("<path>", "file or directory to scan")
  .option("-f, --format <format>", "output format: text, json, markdown", "text")
  .option("-o, --out <file>", "write the report to a file")
  .option("--strict", "exit with code 1 on warnings too (default: errors only)", false)
  .action(async (target: string, opts: { format: string; out?: string; strict: boolean }) => {
    const format = opts.format as "text" | "json" | "markdown";
    if (!["text", "json", "markdown"].includes(format)) {
      console.error(pc.red(`Unknown format: ${opts.format}. Use text, json, or markdown.`));
      process.exitCode = 2;
      return;
    }
    const report = await scanPath(path.resolve(target));
    const output = formatReport(report, format, process.cwd());

    if (opts.out) {
      const outPath = path.resolve(opts.out);
      await mkdir(path.dirname(outPath), { recursive: true });
      await writeFile(outPath, output, "utf8");
      console.log(pc.dim(`Report written to ${outPath}`));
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
  .description("Scan the bundled example flows")
  .action(async () => {
    const target = path.resolve(process.cwd(), "examples/flows");
    const report = await scanPath(target);
    console.log(formatReport(report, "text", process.cwd()));
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(pc.red(err instanceof Error ? err.message : String(err)));
  process.exitCode = 2;
});
