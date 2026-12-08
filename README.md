# Fluxolint

Analisador estático para definições de fluxo do Power Automate.

O Fluxolint lê o JSON exportado de um fluxo, percorre gatilhos e ações (incluindo `Scope`, `Condition`, `Foreach` e `Switch` aninhados) e aponta problemas de confiabilidade e governança com sugestões práticas de correção. As verificações são determinísticas — sem chave de API, sem rede, sem IA.

```text
$ fluxolint scan examples/flows

examples/flows/bad-flow.json (4 ações, 1 gatilho)
  ✖ erro  no-hardcoded-secrets        HTTP
    Possível segredo hardcoded em "HTTP" (actions.HTTP.inputs.uri).
    correção: Mova o valor para um parâmetro seguro, variável de ambiente, Key Vault...

  ▲ aviso missing-error-handling      HTTP
    A ação crítica "HTTP" (Http) não tem tratamento para falha ou timeout.
    correção: Adicione uma ramificação paralela ou uma ação seguinte configurada...

  ℹ info  foreach-missing-concurrency  For_each
    O loop Foreach "For_each" não tem configuração explícita de concorrência.
    correção: Defina runtimeConfiguration.concurrency.repetitions explicitamente...

✔ examples/flows/good-flow.json (6 ações)

2 arquivos, 10 ações, 9 achados (1 erro, 6 avisos, 2 infos)
```

## O que ele verifica

| Regra | Severidade | O que pega |
|---|---|---|
| `no-hardcoded-secrets` | erro | Tokens Bearer, chaves de API, senhas ou valores sensíveis embutidos nos inputs. |
| `missing-error-handling` | aviso | Ações críticas (HTTP/chamadas de conector) sem caminho para `Failed`/`TimedOut`/`Skipped`, nem Scope ancestral com captura. |
| `scope-without-catch` | aviso | `Scope` de topo (try) sem um Scope complementar de captura. |
| `http-no-retry-policy` | info | Ações HTTP sem `retryPolicy` explícita. |
| `foreach-missing-concurrency` | info | Loops `Foreach` sem configuração explícita de concorrência. |
| `default-action-name` | aviso | Ações com nome padrão gerado, como `Compose_2`, `HTTP`, `For_each`. |

As regras são propositalmente conservadoras: preferem sinal claro e explicável a alertas ruidosos.

## Instalação / uso

```bash
git clone https://github.com/devgah/fluxolint.git
cd fluxolint
npm ci
npm run build
```

Analisar um arquivo ou diretório:

```bash
npx tsx src/cli.ts scan caminho/para/flow.json
npx tsx src/cli.ts scan caminho/para/flows/ --format markdown --out relatorio.md
npx tsx src/cli.ts scan caminho/para/flows/ --format json
```

Opções:

- `--format text|json|markdown` — formato de saída (padrão: `text`)
- `--out <arquivo>` — grava o relatório em arquivo
- `--strict` — retorna código 1 também em avisos (padrão: só erros)

## Demo

```bash
npm run demo
```

Analisa os fluxos de exemplo em `examples/flows/` (um intencionalmente problemático e um endurecido).

## Uso como biblioteca

```ts
import { scanFile, scanPath, scanDefinition } from "fluxolint";

const resultado = await scanFile("./flow.json");
console.log(resultado.findings);

const relatorio = await scanPath("./flows");
console.log(relatorio.totals);
```

## Formatos de entrada aceitos

- `{ "properties": { "definition": { ... }, "connectionReferences": { ... } } }`
- `{ "definition": { ... } }`
- definição direta com `triggers` / `actions`

As ações são percorridas recursivamente, incluindo `Scope`, `Foreach`, `If` (then/else), casos/default de `Switch` e `Until`.

## Desenvolvimento

```bash
npm test         # vitest
npm run typecheck
npm run build
```

## Estrutura do projeto

```text
src/
  cli.ts            # CLI (scan, demo)
  parser.ts         # leitura do JSON e caminhada pelas ações
  scan.ts           # execução das regras
  report.ts         # formatadores text/json/markdown
  rules/            # uma regra por arquivo
examples/flows/     # fluxos de exemplo usados no demo
tests/              # parser, regras e varredura ponta a ponta
```

## Licença

MIT
