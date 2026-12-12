# ADR-018 — O relógio de jogo é grosso, e só a engine o avança

- **Status:** Aceito em 2026-12-12. Responde a questão Q-B.
- **Contexto:** a engine não tinha noção de tempo entre turnos, e essa ausência
  única produzia seis dívidas declaradas em quatro arquivos (duração de Grapple e
  Feint, imunidade de 10 min do Demoralize, 1 h de imunidade do Treat Wounds,
  efeitos em `hours`/`days`, `Frequency` de período longo, efeito em rodadas fora
  de combate). Duas delas eram **prompt fazendo papel de engine**: a imunidade do
  Treat Wounds é só uma frase para o modelo (`agent.ts`, "can only be treated
  again after an hour of story time") — nada impede um segundo Treat Wounds.
  Isso viola a doutrina 1.
- **Decisão:** um relógio **grosso**, em minutos, no `GameState`, que **só a
  engine avança**, e só por evento que ela conhece:
  - descanso noturno (8 h), Treat Wounds (10 min), rodada de combate (6 s);
  - **não** por "viagem declarada" ou "horas depois" narrado — isso faria do
    modelo a fonte de quanto tempo passou, violando a
    [Régua](0002-mecanica-em-codigo-voz-no-llm.md).

  Imunidades viram "até o relógio chegar em X". A imunidade do Demoralize dentro
  de combate é "pelo resto do combate" — nem precisa do relógio.
- **Consequências:** fecha quatro das seis dívidas. Ficam declaradas: efeito em
  rodadas concedido fora de combate (não há tick) e o tempo narrado que a engine
  não viu passar. Save antigo sem relógio carrega com o campo opcional.
- **Revisitar quando:** um play-test mostrar que o tempo narrado e o relógio
  divergem a ponto de o jogador notar — aí a pergunta é se o jogador (não o
  modelo) pode declarar tempo passado, por comando explícito.
