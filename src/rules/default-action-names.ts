import type { Finding, Rule } from "../types.js";

const DEFAULT_NAME = /^(Compose|Condition|For_each|Apply_to_each|Switch|Scope|Do_until|Select|Filter_array|Create_HTML_table|Parse_JSON|Initialize_variable|Set_variable|Increment_variable|Append_to_array_variable|Append_to_string_variable|HTTP|Send_an_HTTP_request|Get_items|Get_item|Create_item|Update_item|Delete_item|Send_an_email|Send_an_email_\(V2\)|List_rows|Add_a_row_into_a_table|Respond_to_a_PowerApp_or_flow)(?:_[0-9]+)?$/i;

export const defaultActionNamesRule: Rule = {
  id: "default-action-name",
  severity: "warning",
  description: "Sinaliza ações que ainda usam o nome padrão gerado pelo Power Automate.",
  check(ctx) {
    const findings: Finding[] = [];
    for (const action of ctx.actions) {
      if (!DEFAULT_NAME.test(action.name)) continue;
      findings.push({
        ruleId: this.id,
        severity: this.severity,
        message: `A ação "${action.name}" usa um nome padrão.`,
        action: action.name,
        path: action.path,
        suggestion:
          "Renomeie a ação para descrever sua intenção (por exemplo, 'Obter cliente no Dataverse' em vez de 'Get_item_2'). Nomes claros facilitam o diagnóstico de falhas e tornam revisões mais seguras.",
      });
    }
    return findings;
  },
};
