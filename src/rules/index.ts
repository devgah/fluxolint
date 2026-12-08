import type { Rule } from "../types.js";
import { hardcodedSecretsRule } from "./hardcoded-secrets.js";
import { defaultActionNamesRule } from "./default-action-names.js";
import { missingErrorHandlingRule } from "./missing-error-handling.js";
import { foreachConcurrencyRule } from "./foreach-concurrency.js";
import { httpNoRetryRule } from "./http-no-retry.js";
import { scopeNoCatchRule } from "./scope-no-catch.js";

export const rules: Rule[] = [
  hardcodedSecretsRule,
  missingErrorHandlingRule,
  scopeNoCatchRule,
  httpNoRetryRule,
  foreachConcurrencyRule,
  defaultActionNamesRule,
];

export {
  hardcodedSecretsRule,
  defaultActionNamesRule,
  missingErrorHandlingRule,
  foreachConcurrencyRule,
  httpNoRetryRule,
  scopeNoCatchRule,
};
