# ADR-013 — Documentação separada por tempo verbal; número medido não mora em prosa

- **Status:** Aceito em 2026-08-22 · **emendado em 2026-12-12**: o README passa a citar teste.
- **Contexto:** uma auditoria da documentação inteira, feita com a suíte rodada
  de verdade, não encontrou um documento desatualizado — encontrou uma estrutura
  que **produz** desatualização.

## O que a auditoria mediu (2026-08-22)

| achado | evidência |
|---|---|
| **Quatro contagens diferentes** para o mesmo valor | `README.md` dizia 393 (em dois lugares), `DECISOES-E-CONTEXTO.md` dizia 393 na §1 e **195** na §6, `ROADMAP.md` dizia 774, `CLAUDE.md` dizia 743. Real na data: 778 |
| **Invariante fantasma** | três documentos afirmavam um "teto congelado (0,62)" para o balde CEGO. O código o havia substituído por pisos absolutos meses antes. Se o teto existisse, estaria **vermelho** — a proporção real era 64,0% |
| **Documento mandando refazer o que já existia** | o `CLAUDE.md` listava "ações de perícia com consequência" como *não iniciada*. Estavam entregues em dois PRs, com dois arquivos de teste |
| **Registro congelado que era cópia** | o `ROADMAP-LEGADO` tinha 503 de 647 linhas idênticas ao arquivo vivo; só 98 eram únicas |
| **Roadmap que era arquivo morto** | 524 de 732 linhas registravam trabalho concluído |
| **Documento órfão** | `colisao-de-nomes.md` não era referenciado por nenhum arquivo nem pelo código |

**A causa é uma só:** o mesmo fato — sobretudo o fato *medido* — era copiado em
quatro arquivos que se referenciavam entre si, e envelhecia em cada cópia num
ritmo diferente. Corrigir os números seria consertar o sintoma; eles derivariam
de novo no PR seguinte.

## Decisão

**1. Um documento por tempo verbal.** Cada arquivo responde a uma pergunta, e
só a ela:

| arquivo | pergunta | quem escreve |
|---|---|---|
| [`../ESTADO.md`](../ESTADO.md) | o que existe **hoje**? | quem entrega, no mesmo PR |
| `docs/adr/*.md` (este diretório) | por que foi decidido assim? | quem decide, antes de executar |
| [`../ROADMAP.md`](../ROADMAP.md) | o que **falta**? | item sai daqui quando entra no HISTORICO |
| [`../HISTORICO.md`](../HISTORICO.md) | o que já foi entregue? | congelado; não se reescreve |
| [`../QUESTOES-ABERTAS.md`](../QUESTOES-ABERTAS.md) | o que ainda não foi decidido? | vira ADR quando decidido |
| `README.md` (raiz, EN) | o que é isto e como rodo? | público |
| `CLAUDE.md` (raiz, PT) | como se trabalha aqui? | doutrinas + execução |

Fato que pertence a dois arquivos **é escrito em um e linkado do outro**.

**2. Número medido não mora em prosa.** Toda medição viva (contagem de testes,
linhas `[T*]`, invariantes da bateria de simulação, gate da feat-audit) existe
num único bloco do `ESTADO.md`, delimitado por marcadores e **gerado** por
`npm run status`. Prosa cita o bloco; não o repete.

**3. Registro histórico é snapshot e pode ter número.** Um ADR registra o que
foi medido no dia em que a decisão foi tomada — apagar isso destruiria a
evidência que a justifica. O mesmo vale para o `HISTORICO.md`: o gate de uma
entrega é o número daquele dia, e atualizá-lo apagaria a comparação. Por isso
`docs/adr/*` e `docs/HISTORICO.md` são **isentos** da regra 2 — em troca,
carregam sempre a data da medição que citam.

**4. A regra é executável.** `packages/server/src/docs-lint.test.ts` roda a cada
`npm test` e fica vermelho se: um número medido aparecer em prosa fora do bloco
gerado; os pisos citados no `ESTADO.md` divergirem das constantes do código; ou
um `ADR-NNN` citado em qualquer documento ou no código não resolver para arquivo.

## Consequências

- Entregar passa a incluir `npm run status --write`. É uma linha, e é o que
  torna a regra 2 barata o bastante para ser seguida.
- `DECISOES-E-CONTEXTO.md`, `ROADMAP-LEGADO-2026-08-15.md` e
  `colisao-de-nomes.md` deixam de existir: viram `docs/adr/*`, `HISTORICO.md` e
  o anexo do [ADR-010](0010-desambiguacao-de-nome.md), respectivamente.
- Um ADR passa a ser citável por arquivo e link, não por número de linha dentro
  de um arquivo de 585 linhas.
- Custo aceito: mais arquivos. Em troca, cada um cabe na cabeça e tem um dono
  claro no momento de escrever.

## Revisitar quando

O `docs-lint` começar a ser contornado (número medido reaparecendo em prosa
disfarçado, ou padrões sendo removidos da lista para "passar"). Isso seria sinal
de que a regra 2 está cara demais — e a resposta é baratear a geração, nunca
afrouxar a checagem.

## Emendado em 2026-12-12 — afirmação também deriva

O `docs-lint` policia número em prosa, mas não **afirmação**. Na data, o README
prometia "Invented healing is rejected", "full RAW dying/recovery", "expires in
code" e "real slots… heightening" — e as quatro eram falsas (code-review de
2026-12-12). Número errado não machuca ninguém; promessa falsa na vitrine sim.

**Decisão (Q20):** cada item da lista "What the engine actually runs" do README
cita o arquivo de teste que o prova, e o `docs-lint` confere que o arquivo
existe. Item sem teste sai da lista. Quando um ADR é superado pelo código, ele
ganha uma seção **"Emendado em <data>"** em vez de ser reescrito (convenção no
[índice](README.md)).
