/**
 * `npm run status` — o único lugar onde número medido é escrito.
 *
 * ## Por que este script existe
 *
 * Em 2026-08-22 uma auditoria da documentação encontrou QUATRO contagens de
 * teste diferentes para o mesmo valor (393, 195, 743, 774 — real: 778), um
 * invariante citado em três arquivos que o código havia substituído meses
 * antes, e um documento mandando reimplementar uma feature já entregue. Nenhum
 * desses erros foi descuido: eles são o que acontece quando o mesmo fato mora
 * em prosa, copiado em quatro arquivos que envelhecem em ritmos diferentes.
 *
 * O ADR-013 fecha isso com uma regra: **número medido não mora em prosa**, mora
 * no bloco gerado do `docs/ESTADO.md`. Este script é o gerador — e
 * `src/docs-lint.test.ts` é o guarda que fica vermelho quando alguém escreve um
 * número medido fora dele.
 *
 * ## O que ele mede, e como
 *
 * Ele NÃO recalcula nada por conta própria — isso criaria uma segunda fonte de
 * verdade, que é exatamente o problema que ele resolve. Ele **roda as
 * ferramentas reais** e lê a saída delas:
 *
 * - `vitest run` nos dois workspaces → contagem de testes e as linhas `[T*]`;
 * - `sim-battery.ts` → invariantes verificadas e cobertura das fichas em jogo;
 * - o relatório mais recente de `scripts/feat-audit/` → o gate da bateria (que
 *   custa GPU e por isso é LIDO, nunca rodado aqui).
 *
 * Uso:
 *   npm run status            # imprime o bloco
 *   npm run status -- --write # reescreve o bloco no docs/ESTADO.md
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { KNOWN_FLOOR, MECHANIZED_FLOOR } from "../src/rules/coverage.js";

const here = dirname(fileURLToPath(import.meta.url));
const serverDir = resolve(here, "..");
const repoRoot = resolve(serverDir, "../..");
const estadoPath = join(repoRoot, "docs/ESTADO.md");

const INICIO = "<!-- STATUS:BEGIN — gerado por `npm run status --write`; não editar à mão -->";
const FIM = "<!-- STATUS:END -->";

/**
 * Roda um comando e devolve a saída MESMO em caso de erro.
 *
 * Vitest sai com código 1 quando um teste falha, e `execFileSync` lança nesse
 * caso — mas a saída ainda contém os números que queremos. Um `npm run status`
 * que explode com a suíte vermelha seria inútil justamente na hora em que se
 * quer saber o que mudou.
 */
function run(cmd: string, args: string[], cwd: string): string {
  try {
    return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string };
    return `${err.stdout ?? ""}\n${err.stderr ?? ""}`;
  }
}

/**
 * `Tests  747 passed (747)` → 747; `Tests  6 failed | 741 passed (747)` → 747 + 6 falhas.
 *
 * O total vem dos parênteses porque é o único formato que a suíte imprime dos
 * dois jeitos. E a falha é REPORTADA: um bloco de status que esconde vermelho
 * seria a mesma desonestidade que este script existe para impedir.
 */
function contaTestes(saida: string): { total: number; falhas: number } | null {
  const total = /Tests\s+[^\n]*?\((\d+)\)/.exec(saida);
  if (!total) return null;
  const falhas = /Tests\s+(\d+)\s+failed/.exec(saida);
  return { total: Number(total[1]), falhas: falhas ? Number(falhas[1]) : 0 };
}

/** Toda linha `[T\d] …` impressa pela suíte, na ordem em que aparece. */
function linhasDeMetrica(saida: string): string[] {
  const vistas = new Set<string>();
  const out: string[] = [];
  for (const linha of saida.split("\n")) {
    const m = /^(\[T\d\].*)$/.exec(linha.trim());
    if (!m) continue;
    const texto = m[1]!.trim();
    if (vistas.has(texto)) continue;
    vistas.add(texto);
    out.push(texto);
  }
  return out.sort((a, b) => a.localeCompare(b, "en"));
}

/** A rodada de bateria mais recente — ela custa GPU, então é lida, nunca rodada. */
function gateDaBateria(): { data: string; veredito: string; cobertura: string } | null {
  const dir = join(serverDir, "scripts/feat-audit");
  let arquivos: string[];
  try {
    arquivos = readdirSync(dir).filter((f) => /^report-\d{4}-\d{2}-\d{2}\.md$/.test(f));
  } catch {
    return null;
  }
  if (arquivos.length === 0) return null;
  const maisRecente = arquivos.sort().at(-1)!;
  const texto = readFileSync(join(dir, maisRecente), "utf8");
  const veredito = /^\s*(\d+\s+cenários\s*\|.*)$/m.exec(texto)?.[1]?.trim() ?? "não encontrado";
  const cobertura =
    /\*\*(Cobertura de asserção de uso:[^*]*)\*\*/.exec(texto)?.[1]?.trim() ?? "não encontrada";
  return { data: maisRecente.slice(7, 17), veredito, cobertura };
}

function main(): void {
  const escrever = process.argv.includes("--write");

  process.stderr.write("rodando a suíte do servidor…\n");
  const saidaServer = run("npx", ["vitest", "run"], serverDir);
  process.stderr.write("rodando a suíte do brain…\n");
  const saidaBrain = run("npx", ["vitest", "run"], join(repoRoot, "packages/brain"));
  process.stderr.write("rodando a bateria de simulação…\n");
  const saidaSim = run("npx", ["tsx", "scripts/sim-battery.ts"], serverDir);

  const testesServer = contaTestes(saidaServer);
  const testesBrain = contaTestes(saidaBrain);
  const total =
    testesServer && testesBrain ? testesServer.total + testesBrain.total : null;
  const falhas = (testesServer?.falhas ?? 0) + (testesBrain?.falhas ?? 0);
  const nota = (c: { total: number; falhas: number } | null) =>
    c === null ? "?" : c.falhas > 0 ? `${c.total} (${c.falhas} VERMELHOS)` : String(c.total);

  const metricas = linhasDeMetrica(saidaServer);
  const coberturaSim = /^COBERTURA das fichas:.*$/m.exec(saidaSim)?.[0] ?? "não encontrada";
  /**
   * Só a contagem de VIOLAÇÕES entra no bloco.
   *
   * A bateria escolhe personagens e inimigos por seed, mas rola os dados com o
   * `Math.random` da engine real — então o VOLUME (turnos, rolagens,
   * verificações) muda a cada rodada. Gravar volume aqui faria o bloco mudar
   * sozinho a cada `--write`, e um arquivo que muda sem ninguém mexer nele é
   * exatamente o tipo de ruído que este script existe para eliminar.
   *
   * O que é estável, e o que importa, é: houve contradição? A cobertura das
   * fichas também é estável, porque vem do corpus seeded.
   */
  const violacoes = /INVARIANTES: [\d.]+ verificações, (\d+) violação/.exec(saidaSim)?.[1] ?? "?";
  const bateria = gateDaBateria();

  const commit = run("git", ["rev-parse", "--short", "HEAD"], repoRoot).trim();
  const hoje = new Date().toISOString().slice(0, 10);

  const linhas = [
    INICIO,
    "",
    `**Medido em ${hoje}, no commit \`${commit}\`.**`,
    "",
    "### Suíte",
    "",
    "| suíte | testes |",
    "|---|---|",
    `| \`packages/server\` | ${nota(testesServer)} |`,
    `| \`packages/brain\` | ${nota(testesBrain)} |`,
    `| **total** | **${total ?? "?"}**${falhas > 0 ? ` — ⚠️ ${falhas} falhando` : ""} |`,
    "",
    "É **piso, não meta**: todo comportamento mecânico novo nasce com teste.",
    "",
    "### Pisos do `[T9]` (o invariante de cobertura de ficha)",
    "",
    "| piso | valor | significa |",
    "|---|---|---|",
    `| \`MECHANIZED_FLOOR\` | ${MECHANIZED_FLOOR} | entradas que a engine APLICA — se cair, houve regressão de mecânica |`,
    `| \`KNOWN_FLOOR\` | ${KNOWN_FLOOR} | aplicadas + declaradas — se cair, a engine passou a IGNORAR em silêncio |`,
    "",
    "São absolutos, não proporcionais, e só podem subir. Vêm de",
    "`rules/coverage.ts`; o `docs-lint` fica vermelho se esta tabela divergir do código.",
    "",
    "### Linhas de métrica do `npm test`",
    "",
    "```",
    ...(metricas.length > 0 ? metricas : ["(nenhuma — o dataset gerado está ausente?)"]),
    "```",
    "",
    "### Bateria de simulação (`npm run sim`, sem GPU)",
    "",
    `- **violações de invariante: ${violacoes}**`,
    `- \`${coberturaSim}\``,
    "",
    "> O VOLUME de uma rodada (turnos, rolagens, verificações) **varia**: a seed",
    "> escolhe personagens e inimigos, mas os dados são rolados com o `Math.random`",
    "> da engine real. Rode `npm run sim` para ver os números da sua rodada.",
    "",
    "### Gate da bateria feat-audit (GPU — lido do relatório, não rodado)",
    "",
    ...(bateria
      ? [
          `Rodada de **${bateria.data}** · \`scripts/feat-audit/report-${bateria.data}.md\``,
          "",
          `- ${bateria.veredito}`,
          `- ${bateria.cobertura}`,
          "",
          "> Cenário **sem asserção** é ponto cego declarado: passar ali significa",
          "> apenas que nada quebrou. E nenhum destes números é comparável com os",
          "> gates anteriores a 2026-07-26 — ver [HISTORICO.md](HISTORICO.md).",
        ]
      : ["_(nenhum relatório de bateria encontrado)_"]),
    "",
    FIM,
  ];

  const bloco = linhas.join("\n");

  if (!escrever) {
    process.stdout.write(`${bloco}\n`);
    return;
  }

  const estado = readFileSync(estadoPath, "utf8");
  const ini = estado.indexOf(INICIO);
  const fim = estado.indexOf(FIM);
  if (ini < 0 || fim < 0) {
    process.stderr.write(`marcadores STATUS não encontrados em ${estadoPath}\n`);
    process.exit(1);
  }
  writeFileSync(estadoPath, estado.slice(0, ini) + bloco + estado.slice(fim + FIM.length));
  process.stderr.write(`bloco escrito em ${estadoPath}\n`);
}

main();
