/**
 * O guarda contra deriva da documentação.
 *
 * ## O que ele existe para impedir
 *
 * Auditoria de 2026-08-22: a documentação afirmava **quatro contagens de teste
 * diferentes** para o mesmo valor (393, 195, 743, 774 — real: 778), duas delas
 * no MESMO arquivo; citava em três lugares um invariante ("teto congelado de
 * 0,62") que o código havia trocado por pisos absolutos meses antes — e que, se
 * ainda existisse, estaria vermelho; e mandava reimplementar uma feature já
 * entregue em dois PRs.
 *
 * Nada disso foi descuido. É o que acontece quando o mesmo fato mora em prosa,
 * copiado em arquivos que envelhecem em ritmos diferentes. O ADR-013 fecha com
 * uma regra — **número medido não mora em prosa, mora no bloco gerado do
 * `docs/ESTADO.md`** — e este teste é o que torna a regra executável.
 *
 * ## O que ele deliberadamente NÃO policia
 *
 * Só o conjunto **volátil**: contagem de testes, cobertura de ficha, gate da
 * bateria, invariantes da simulação e os pisos do `[T9]`. São os números que
 * mudam a cada PR, e são exatamente os que derivaram.
 *
 * Censo de dataset (quantos escudos sem hardness, quantos iconics vazios) NÃO
 * entra: o dataset é pinado num ref, esses números são estáveis, e eles moram
 * no item de roadmap que age sobre eles — é lá que precisam ser lidos. Um lint
 * que tenta policiar tudo vira um lint que alguém desliga.
 *
 * `docs/adr/*` e `docs/HISTORICO.md` são **isentos por design**: são registros
 * datados, e o número de um ADR é a evidência que justifica a decisão. Apagá-lo
 * destruiria o motivo.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { KNOWN_FLOOR, MECHANIZED_FLOOR } from "./rules/coverage.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");
const ler = (rel: string) => readFileSync(join(repoRoot, rel), "utf8");

const ESTADO = "docs/ESTADO.md";
const INICIO = "<!-- STATUS:BEGIN";
const FIM = "<!-- STATUS:END -->";

/** Os documentos de PROSA — os que só podem citar o bloco, nunca repeti-lo. */
const PROSA = ["README.md", "CLAUDE.md", "docs/ROADMAP.md", "docs/QUESTOES-ABERTAS.md"];

/** O `ESTADO.md` sem o bloco gerado: o resto dele também é prosa. */
function estadoSemBloco(): string {
  const t = ler(ESTADO);
  const ini = t.indexOf(INICIO);
  const fim = t.indexOf(FIM);
  if (ini < 0 || fim < 0) return t;
  return t.slice(0, ini) + t.slice(fim + FIM.length);
}

/**
 * Os padrões do conjunto volátil. Cada um vem de um erro REAL da auditoria —
 * acrescentar um padrão aqui só se justifica quando um número novo derivar.
 */
const VOLATEIS: { nome: string; re: RegExp }[] = [
  { nome: "contagem de testes", re: /\b\d{2,5}\s+(?:unit\s+)?(?:testes|tests)\b/i },
  { nome: "cobertura de ficha (MECANIZADO/DECLARADO/CEGO)", re: /\b(?:MECANIZADO|DECLARADO|CEGO)\s+\d/ },
  { nome: "veredito da bateria", re: /\b\d+\s*(?:PASS|FAIL|FLAKY|SUSPECT)\b/ },
  { nome: "cobertura de asserção da bateria", re: /\b\d+\/75\b/ },
  { nome: "invariantes da simulação", re: /\b[\d.]+\s+(?:invariantes|verificações)\b/ },
  { nome: "piso de cobertura", re: /\b(?:MECHANIZED_FLOOR|KNOWN_FLOOR)\s*[=:]\s*\d/ },
  { nome: "teto proporcional (invariante aposentado)", re: /teto\s+congelado/i },
];

/** Arquivos que deixaram de existir e não podem ser linkados. */
const APAGADOS = [
  "DECISOES-E-CONTEXTO.md",
  "ROADMAP-LEGADO-2026-08-15.md",
  "colisao-de-nomes.md",
];

function linhasDe(texto: string): { n: number; linha: string }[] {
  return texto.split("\n").map((linha, i) => ({ n: i + 1, linha }));
}

/** Trecho em bloco de código não é afirmação do documento — é amostra de saída. */
function foraDeCodigo(texto: string): { n: number; linha: string }[] {
  const out: { n: number; linha: string }[] = [];
  let dentro = false;
  for (const { n, linha } of linhasDe(texto)) {
    if (/^\s*```/.test(linha)) {
      dentro = !dentro;
      continue;
    }
    if (!dentro) out.push({ n, linha });
  }
  return out;
}

describe("documentação: número medido não mora em prosa (ADR-013)", () => {
  for (const arquivo of PROSA) {
    it(`${arquivo} não repete número do bloco gerado`, () => {
      if (!existsSync(join(repoRoot, arquivo))) return;
      const achados: string[] = [];
      for (const { n, linha } of foraDeCodigo(ler(arquivo))) {
        for (const { nome, re } of VOLATEIS) {
          if (re.test(linha)) achados.push(`${arquivo}:${n} [${nome}] ${linha.trim()}`);
        }
      }
      expect(
        achados,
        `número medido em prosa. Ele deriva sozinho — cite \`docs/ESTADO.md\` em vez de repetir:\n${achados.join("\n")}`,
      ).toEqual([]);
    });
  }

  it("ESTADO.md só tem número medido DENTRO do bloco gerado", () => {
    const achados: string[] = [];
    for (const { n, linha } of foraDeCodigo(estadoSemBloco())) {
      for (const { nome, re } of VOLATEIS) {
        if (re.test(linha)) achados.push(`${ESTADO}:~${n} [${nome}] ${linha.trim()}`);
      }
    }
    expect(achados, `fora do bloco STATUS:\n${achados.join("\n")}`).toEqual([]);
  });

  it("o bloco gerado existe e está delimitado", () => {
    const t = ler(ESTADO);
    expect(t.indexOf(INICIO), "marcador STATUS:BEGIN ausente").toBeGreaterThanOrEqual(0);
    expect(t.indexOf(FIM), "marcador STATUS:END ausente").toBeGreaterThan(t.indexOf(INICIO));
  });
});

describe("documentação: promessa do README cita o teste que a prova (emenda do ADR-013)", () => {
  /**
   * Em 2026-12-12 o README prometia "Invented healing is rejected", "full RAW
   * dying", "expires in code" e "heightening" — as quatro falsas. Número errado
   * não machuca ninguém; promessa falsa na vitrine, sim. Cada item da lista
   * "What the engine actually runs" precisa apontar um arquivo de teste que
   * exista. Não prova que o teste cobre a frase — prova que alguém teve de
   * escolher um, e que ele não sumiu.
   */
  it("cada item de 'What the engine actually runs' cita um teste que existe", () => {
    const texto = ler("README.md");
    const ini = texto.indexOf("## What the engine actually runs");
    expect(ini, "seção 'What the engine actually runs' sumiu do README").toBeGreaterThanOrEqual(0);
    const fim = texto.indexOf("\n## ", ini + 1);
    const secao = texto.slice(ini, fim < 0 ? undefined : fim);

    const itens = secao.split(/\n(?=- )/).filter((b) => b.startsWith("- "));
    expect(itens.length, "a lista de promessas ficou vazia").toBeGreaterThan(0);

    const problemas: string[] = [];
    for (const item of itens) {
      const titulo = item.split("\n")[0]!.slice(0, 60);
      const m = /\(test: `([^`]+\.test\.ts)`\)/.exec(item);
      if (!m) problemas.push(`sem teste citado: ${titulo}`);
      else if (!existsSync(join(repoRoot, m[1]!))) problemas.push(`teste não existe (${m[1]}): ${titulo}`);
    }
    expect(problemas, problemas.join("\n")).toEqual([]);
  });
});

describe("documentação: os pisos citados são os do código", () => {
  /**
   * O modo de falha exato de 2026-08-22: três documentos afirmavam um teto de
   * 0,62 que o código já não usava — e que estaria vermelho se usasse.
   */
  it("a tabela de pisos do ESTADO.md bate com rules/coverage.ts", () => {
    const t = ler(ESTADO);
    const bloco = t.slice(t.indexOf(INICIO), t.indexOf(FIM));
    if (!/MECHANIZED_FLOOR/.test(bloco)) return; // bloco ainda não gerado

    const lido = (nome: string): number | null => {
      const m = new RegExp(`${nome}\\\`?\\s*\\|\\s*(\\d+)`).exec(bloco);
      return m ? Number(m[1]) : null;
    };
    expect(lido("MECHANIZED_FLOOR"), "o ESTADO.md afirma um piso diferente do código").toBe(
      MECHANIZED_FLOOR,
    );
    expect(lido("KNOWN_FLOOR"), "o ESTADO.md afirma um piso diferente do código").toBe(KNOWN_FLOOR);
  });
});

describe("documentação: referências resolvem", () => {
  const adrDir = join(repoRoot, "docs/adr");
  const arquivosAdr = existsSync(adrDir) ? readdirSync(adrDir) : [];
  const numerosExistentes = new Set(
    arquivosAdr.map((f) => /^(\d{4})-/.exec(f)?.[1]).filter((n): n is string => Boolean(n)),
  );

  /** Onde um ADR pode ser citado: documentos vivos + código de produção. */
  function fontesQueCitamAdr(): { arquivo: string; texto: string }[] {
    const docs = ["README.md", "CLAUDE.md", ...docsMarkdown()];
    const fontes = docs.map((f) => ({ arquivo: f, texto: ler(f) }));
    for (const dir of ["packages/server/src", "packages/shared/src", "packages/brain/src"]) {
      for (const f of arquivosTs(join(repoRoot, dir))) {
        fontes.push({ arquivo: f, texto: readFileSync(join(repoRoot, f), "utf8") });
      }
    }
    return fontes;
  }

  function docsMarkdown(): string[] {
    const out: string[] = [];
    for (const f of readdirSync(join(repoRoot, "docs"))) {
      if (f.endsWith(".md")) out.push(`docs/${f}`);
    }
    for (const f of arquivosAdr) if (f.endsWith(".md")) out.push(`docs/adr/${f}`);
    return out;
  }

  function arquivosTs(abs: string): string[] {
    const out: string[] = [];
    const anda = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) anda(p);
        else if (e.name.endsWith(".ts")) out.push(p.slice(repoRoot.length + 1));
      }
    };
    anda(abs);
    return out;
  }

  it("todo ADR-NNN citado existe como arquivo em docs/adr/", () => {
    const orfaos: string[] = [];
    for (const { arquivo, texto } of fontesQueCitamAdr()) {
      for (const { linha } of linhasDe(texto)) {
        // O índice anuncia o PRÓXIMO número livre — ele não existe por definição.
        if (/próximo número livre/i.test(linha)) continue;
        for (const m of linha.matchAll(/ADR-(\d{3})/g)) {
          if (!numerosExistentes.has(`0${m[1]}`)) orfaos.push(`${arquivo}: ADR-${m[1]}`);
        }
      }
    }
    expect([...new Set(orfaos)], `ADR citado que não existe:\n${orfaos.join("\n")}`).toEqual([]);
  });

  it("nenhum documento vivo linka arquivo apagado", () => {
    const achados: string[] = [];
    for (const arquivo of docsMarkdown().concat("README.md", "CLAUDE.md")) {
      if (arquivo === "docs/HISTORICO.md") continue; // registro histórico pode nomear o passado
      const texto = ler(arquivo);
      for (const { n, linha } of linhasDe(texto)) {
        // Só LINK conta. Citar o nome do arquivo antigo em prosa é legítimo —
        // é assim que um ADR diz de onde foi migrado, e apagar isso apagaria a
        // procedência. O que não pode existir é um link que não abre.
        for (const m of linha.matchAll(/\]\(([^)#\s]+)/g)) {
          const alvo = m[1]!;
          for (const morto of APAGADOS) {
            if (alvo.endsWith(morto)) achados.push(`${arquivo}:${n} → ${alvo}`);
          }
        }
      }
    }
    expect(achados, `link para arquivo que não existe mais:\n${achados.join("\n")}`).toEqual([]);
  });

  it("todo link relativo entre documentos resolve", () => {
    const quebrados: string[] = [];
    for (const arquivo of docsMarkdown().concat("README.md", "CLAUDE.md")) {
      const base = dirname(join(repoRoot, arquivo));
      for (const m of ler(arquivo).matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
        const alvo = m[1]!;
        if (/^(https?:|mailto:)/.test(alvo)) continue;
        if (!existsSync(resolve(base, alvo))) quebrados.push(`${arquivo} → ${alvo}`);
      }
    }
    expect(quebrados, `link quebrado:\n${quebrados.join("\n")}`).toEqual([]);
  });
});
