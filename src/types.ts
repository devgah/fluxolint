export type Severity = "error" | "warning" | "info";

export interface Finding {
  ruleId: string;
  severity: Severity;
  message: string;
  action?: string;
  path?: string;
  suggestion: string;
}

export interface Rule {
  id: string;
  severity: Severity;
  description: string;
  check: (ctx: FlowContext) => Finding[];
}

export interface FlowAction {
  name: string;
  type: string;
  runAfter: Record<string, string[]>;
  inputs?: unknown;
  raw: Record<string, unknown>;
  /** Dot path like "actions.Scope.actions.Compose" */
  path: string;
  parent?: string;
}

export interface FlowTrigger {
  name: string;
  type: string;
  raw: Record<string, unknown>;
}

export interface FlowContext {
  filePath: string;
  definition: Record<string, unknown>;
  triggers: FlowTrigger[];
  actions: FlowAction[];
  connectionReferences: Record<string, unknown>;
  raw: unknown;
}

export interface ScanResult {
  file: string;
  findings: Finding[];
  stats: {
    actions: number;
    triggers: number;
    errors: number;
    warnings: number;
    infos: number;
  };
}

export interface ScanReport {
  results: ScanResult[];
  totals: {
    files: number;
    actions: number;
    triggers: number;
    findings: number;
    errors: number;
    warnings: number;
    infos: number;
  };
}
