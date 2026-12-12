# Decisões de arquitetura (ADRs)

Um arquivo por decisão. O número nunca é reutilizado ([ADR-014](0014-nomenclatura-e-execucao.md)).

**Leia antes de propor qualquer mudança de arquitetura.** Se uma tarefa parecer
contradizer uma decisão registrada aqui, **pare e aponte a contradição** em vez
de seguir. Estes arquivos são a conversa que originou o projeto, destilada — um
agente novo não tem acesso a ela de outro jeito.

**Os números dentro de um ADR são snapshot da data da decisão**, e ficam assim
de propósito: são a evidência que justifica a escolha. O presente medido vive em
[`../ESTADO.md`](../ESTADO.md).

| # | decisão | status |
|---|---|---|
| [000](0000-restricoes-inegociaveis.md) | Restrições inegociáveis do projeto | Aceito — é o contrato do produto |
| [001](0001-nao-migrar-para-foundry-vtt.md) | Não migrar para o Foundry VTT | Aceito · **absorveu o 011 em 2026-12-12** |
| [002](0002-mecanica-em-codigo-voz-no-llm.md) | Mecânica em código, voz no LLM (**a Régua**) | Aceito · **emendado em 2026-12-12**: o modelo não escolhe HP |
| [003](0003-ordem-de-evolucao.md) | Ordem de evolução | **Revogado em 2026-12-12** |
| [004](0004-companheiros-uma-voz-por-vez.md) | Companheiros: split mecânico/narrativo, "uma voz por vez" | Aceito · implementado 2026-07-25 |
| [005](0005-rag-sobre-o-brain.md) | Escala de campanha via RAG sobre o Brain | Proposto · **emendado em 2026-12-12**: gatilho novo |
| [006](0006-enforcement-client-side-nao-gbnf.md) | Enforcement de argumento de tool é client-side, não GBNF | Aceito 2026-07-25 |
| [007](0007-import-total-consumo-incremental.md) | Import é TOTAL; consumo é INCREMENTAL | Aceito 2026-07-26 · implementado |
| [008](0008-rule-element-decidivel.md) | Rule element só vira número quando o contexto DECIDE | Aceito 2026-08-03 · **emendado em 2026-08-12 e 2026-12-12** |
| [009](0009-efeito-ativo-com-prazo.md) | O efeito ativo é estado da engine, com prazo do dado | Aceito 2026-08-12 · **emendado em 2026-12-12** |
| [010](0010-desambiguacao-de-nome.md) | Desambiguação de nome: a intenção vem da origem | Aceito 2026-08-15 · implementado |
| [011](0011-posicao-e-relacao.md) | Posição é RELAÇÃO, não geometria | **Fundido no 001 em 2026-12-12** — fica como registro das medições |
| [012](0012-o-teto-esta-na-fonte.md) | O teto está na FONTE; o alvo é saber o que sabe | Aceito 2026-08-15 · **emendado em 2026-12-12**: deixou de ser o alvo |
| [013](0013-documentacao-por-tempo-verbal.md) | Documentação por tempo verbal; número medido não mora em prosa | Aceito 2026-08-22 · **emendado em 2026-12-12** |
| [014](0014-nomenclatura-e-execucao.md) | Nomenclatura do trabalho e configuração de execução | **Fundido no `CLAUDE.md` em 2026-12-12** |
| [015](0015-pronto-e-uma-campanha-sem-estado-mentindo.md) | **"Pronto" é uma campanha do nível 1 ao 5 sem estado mentindo** | Aceito 2026-12-12 — **decide a ordem do roadmap** |
| [016](0016-o-ritmo-do-turno.md) | O ritmo do turno, e as house rules do jogo solo | Aceito 2026-12-12 |
| [017](0017-idioma.md) | Idioma: o jogo em inglês, o trabalho em português | Aceito 2026-12-12 |
| [018](0018-relogio-de-jogo.md) | O relógio de jogo é grosso, e só a engine o avança | Aceito 2026-12-12 |
| [019](0019-estado-com-dono.md) | O `agent.ts` se divide por dono de estado, não por tamanho | Aceito 2026-12-12 |

## Como escrever um ADR novo

O próximo número livre é **ADR-020**. Arquivo: `NNNN-slug-em-kebab.md`, com o
título como `# ADR-NNN — Título`.

Estrutura mínima: **Status** (com data) · **Contexto** (o que estava em jogo,
com a medição) · **Decisão** · **Consequências** (inclusive o custo aceito) ·
**Revisitar quando** (o gatilho que faria mudar de ideia — sem ele, um ADR vira
dogma).

**Quando o código superar um ADR**, ele não é reescrito: ganha no fim uma seção
**"Emendado em <data>"** dizendo o que mudou e por quê, e o status no topo e
nesta tabela passa a citar a emenda. Revogar ou fundir segue a mesma regra — o
arquivo fica, o número nunca volta.

**Um ADR nasce de medição, não de opinião.** Foi assim que as decisões que deram
certo aqui nasceram, e é por não ser assim que os planos escritos no abstrato
precisaram ser reescritos. As questões esperando virar ADR estão em
[`../QUESTOES-ABERTAS.md`](../QUESTOES-ABERTAS.md), e são decididas em sessão de
grill com o dono — não em ferramenta externa.

## Bifurcações consideradas e adiadas

Não fazer sem reabrir a decisão correspondente:

- **Modo dois-modelos** (`RULES_MODEL`/`NARRATIVE_MODEL`): exige um segundo
  `llama-server`; limitado pela VRAM ([ADR-000](0000-restricoes-inegociaveis.md)).
- **LoRA/fine-tune** de um modelo pequeno para tool-calling PF2e: horizonte
  distante, provável overkill. Registrado, não priorizado.
- **Wrapper desktop (Tauri):** troca "aba de navegador" por "app"; esforço baixo,
  puramente de empacotamento. Pode entrar quando a experiência estiver madura.
- **Engine de jogo (Godot/Unity)** ou **Foundry VTT**: mudança de *produto*
  ([ADR-001](0001-nao-migrar-para-foundry-vtt.md)), não deste roadmap.
