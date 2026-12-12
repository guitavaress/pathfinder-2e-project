# ADR-014 — Nomenclatura do trabalho e configuração de execução

- **Status:** Aceito em 2026-08-22 · **fundido no `CLAUDE.md` em 2026-12-12** (ver o fim).
- **Contexto:** a auditoria de 2026-08-22 encontrou **nove esquemas de
  identificação simultâneos**, com colisão confirmada, e um vocabulário de
  planejamento que a própria história do projeto já havia desmentido.

## O que estava quebrado (medido em 2026-08-22)

- **As Fases perderam a ordem.** As entregas que deram certo — dataset completo,
  regras como dados, efeitos ativos, paleta `@` — **não vieram do plano**;
  nasceram de censo. Como o plano não as previa, elas ganharam número decimal
  depois do fato: 2.75 e 2.76 nasceram *depois* de 2.8 e 2.9 já existirem, e no
  arquivo ficaram embaixo delas. "Fase" prometia uma ordem que o trabalho real
  nunca teve.
- **`T` significava duas coisas.** `T1`–`T6` eram tarefas de fase e `[T1]`–`[T9]`
  eram linhas de métrica impressas pelo `npm test`. Havia uma linha do roadmap
  que usava as duas acepções em quinze palavras: *"**T4** — `rules/coverage.ts`
  …; linha **`[T9]`**"*.
- **Duas filas se sobrepunham.** A "fila executável" `E1`–`E5` e a "fila de
  confiabilidade" `1`–`6` descreviam o mesmo trabalho em dois lugares (`E4` era
  o item 6; `E2` era parte do item 2).
- **Uma fase retirada continuava viva no código.** A "Fase 3" foi removida do
  roadmap em 2026-08-15, mas seguia citada em sete pontos de
  `roll-options.ts`, `combat.ts`, `judge.ts` e `run-feat-tests.ts` — e a string
  `(Fase 3)` era impressa em dezenas de linhas de todo relatório da bateria.

## Decisão

**1. "Fase" está aposentada.** Passa a existir só no passado, em
[`../HISTORICO.md`](../HISTORICO.md). Nenhum trabalho novo recebe número de fase.

**2. Trabalho futuro é `W-NN`.** Plano, sequencial, sem decimais e sem
reordenação. **Um item = uma branch = um PR.** Item concluído sai do
[`../ROADMAP.md`](../ROADMAP.md) e entra no `HISTORICO.md`; o número não é
reutilizado. Um item que cresce não vira `W-07.1` — vira `W-11`, com uma linha
dizendo de onde saiu.

**3. `ADR-NNN` é um arquivo.** Um por decisão, em `docs/adr/`, com o número no
nome. Números nunca são reutilizados. Status permitido: `Aceito`,
`Emendado em <data>`, `Substituído por ADR-NNN`, `Proposto`. Os doze ADRs que já
existiam preservam número e texto.

**4. `[T*]` é exclusivo de métrica.** São as linhas que o `npm test` imprime; a
ambiguidade morre junto com as tarefas de fase. **`[T4]` e `[T8]` ficam
retirados** — a sequência tem buracos históricos e reaproveitar um número faria
um relatório antigo mentir. O registro das linhas vivas está no
[`../ESTADO.md`](../ESTADO.md).

**5. Doutrinas 1–4** continuam no `CLAUDE.md` e continuam citadas por número.
São o único esquema numérico que mora fora de `docs/`, e é de propósito: elas
precisam estar no arquivo que carrega a cada sessão.

**6. Todo item do roadmap declara como se executa.** No cabeçalho:

```
**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio
```

O default por tipo de trabalho está tabelado no `CLAUDE.md`; o campo por item
existe para o caso que foge do default, e para que **pegar trabalho não exija
re-decidir**. Aplica-se abrindo a sessão com `claude --model <m> --effort <e>`,
ou com `/model` em sessão.

## Consequências

- Referências cruzadas ficam estáveis: `W-03` é `W-03` para sempre, mesmo que a
  ordem de execução mude.
- O roadmap deixa de sugerir uma sequência obrigatória. Isso é fiel ao que o
  projeto aprendeu: **proposta sem medição não entra**, e o que entra é o que o
  censo mostrou valer.
- As sete citações a "Fase 3" no código ficam órfãs. Não são consertadas aqui de
  propósito: o texto certo a colocar no lugar depende da resposta a **Q-E** em
  [`../QUESTOES-ABERTAS.md`](../QUESTOES-ABERTAS.md), e trocar por "não
  implementado" antes disso apagaria a informação de *por que* não está.

## Revisitar quando

O contador `W-NN` passar de três dígitos, ou se o projeto voltar a ter trabalho
grande o bastante para exigir uma unidade acima do item (aí a unidade nova nasce
com ADR próprio — e não se chama "Fase").

## Fundido no `CLAUDE.md` em 2026-12-12

É convenção de trabalho, não decisão de arquitetura. A fonte passa a ser o
`CLAUDE.md` (seções "Nomenclatura" e "Modelo e Effort"). O arquivo fica como
registro do porquê; o contador `W-NN` e a regra "número nunca reutilizado"
continuam valendo.
