---
name: Meu Hub
description: Hub pessoal para planejar o dia, cuidar das finanças e anotar, calmo e em português.
colors:
  lilac-signature: "#8350C4"
  lilac-mist: "#cdb4ec"
  morning-sky: "#eef4f8"
  sky-panel: "#dbe9f1"
  paper: "#fbfdfe"
  ink: "#161616"
  warm-mute: "#655f50"
  sand-line: "#d9d2bf"
  slate-blue-tint: "#a9c3dc"
  pale-sky-tint: "#c9e0eb"
  lavender-tint: "#b7aad8"
  coral-negative: "#d0364f"
  night-plum: "#1f1b24"
  night-panel: "#2c2433"
  night-card: "#272030"
  moon-ink: "#f4efe2"
  night-mute: "#a39d8c"
  night-line: "#3a372e"
typography:
  display:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 4vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-1.2px"
  headline:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 500
    letterSpacing: "-1px"
  title:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
  body:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  label:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    letterSpacing: "0.08em"
  caption:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
rounded:
  sm: "6px"
  field: "12px"
  item: "14px"
  kpi: "18px"
  tile: "20px"
  panel: "22px"
  frame: "26px"
  full: "999px"
spacing:
  half: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  mid-lg: "20px"
  lg: "24px"
  mid-xl: "28px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.lilac-signature}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    typography: "{typography.body}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    typography: "{typography.body}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
    typography: "{typography.body}"
  search-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "12px 16px"
  chip:
    backgroundColor: "{colors.lilac-mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "4px 8px"
    typography: "{typography.caption}"
  panel:
    backgroundColor: "{colors.sky-panel}"
    rounded: "{rounded.panel}"
    padding: "16px"
  list-item:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.item}"
    padding: "8px 12px"
  nav-item-active:
    backgroundColor: "{colors.lilac-signature}"
    textColor: "{colors.paper}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
---

# Design System: Meu Hub

<!-- impeccable:design-map -->
Name: Meu Hub
Colors: primary: lilac-signature #8350C4; secondary: slate-blue-tint #a9c3dc; tertiary: coral-negative #d0364f; neutral: morning-sky #eef4f8; primary: lilac-mist #cdb4ec (+13 more in the sidecar)
Fonts: Outfit (display, headline, title, body, label, caption)
Spacing: half 4px, xs 8px, sm 12px, md 16px, mid-lg 20px, lg 24px, mid-xl 28px, xl 32px
Radius: sm 6px, field 12px, item 14px, kpi 18px, tile 20px, panel 22px, frame 26px, full 999px
North Star: "A Escrivaninha Serena"
Rules:
- The One Lilac Rule. O acento cheio aparece só em três coisas: a ação principal da tela, o item ativo (menu, aba, filtro) e o progresso.
- The Two-Voice Type Rule. `Outfit` para tudo que é dado, lista, botão, número e título principal; `Instrument Serif` em itálico para a saudação, os subtítulos de tela e as citações breves do cartão Frase do dia.
- The Flat Desk Rule. O que está na mesa é plano; só o que está por cima dela tem sombra.
Elevation:
- Flutuante alto: 0 20px 60px rgba(0,0,0,.35)
- Flutuante médio: 0 10px 28px rgba(0,0,0,.18)
- Flutuante baixo: 0 6px 18px rgba(0,0,0,.12)
- Anel de destaque: inset 0 0 0 1.5px
Don't:
- Don't pôr sombra em painéis, cards ou itens em repouso (The Flat Desk Rule).
- Don't escrever hex fixo para superfície ou texto: isso quebra as outras paletas e o tema escuro.
- Don't parecer painel corporativo: nada de cinza frio, tabelas densas sem respiro ou números brigando por atenção.
- Don't parecer app infantil: nada de cores saturadas fora do acento, ilustrações bobas ou emoji no lugar de ícones.
- Don't parecer neon/gamer: nada de preto puro com brilho, gradientes fortes ou efeitos de luz.
- Don't colocar bordas grossas ou faixas coloridas laterais em cards e alertas.
Do:
- Do desenhar todas as cores com as variáveis (`--bg`, `--panel`, `--card`, `--ink`, `--mute`, `--line`, `--acc`/`--s1` e as tintas) e conferir na paleta padrão e em pelo menos uma outra, no claro e no escuro.
- Do manter a escada tonal fundo → painel → papel para dar profundidade.
- Do usar pílulas (999px) em botões e chips e 22px nos painéis.
- Do reservar o lilás cheio para uma ação principal por área, o item ativo e o progresso (The One Lilac Rule).
- (+4 more)
Map: fonts/
Full: .impeccable/design-full.md (read a section when you need its detail)

## Decisões de interface

- 2026-12-05: Lembretes mantém a dispensa junto às pendências sem repetir o resumo. Contas reúne opções por conta, preservando a conferência visível; Análises resume períodos sem despesas e identifica os atalhos de seção. Orçamentos e reserva orientam a criação com texto breve e mantêm os critérios junto aos formulários.

- 2026-12-05: Rotina apresenta progresso compacto no celular; escalas de humor e energia usam destaque para a escolha ativa. Diário separa sentimentos e escrita, Links recolhe a criação junto da coleção e Backup mostra o estado dos dados em linhas identificadas.

- 2026-12-05: metas agrupam configurações após tarefas e progresso; metas e projetos destacam seus nomes e o próximo passo. Hábitos identifica o dia atual na grade, Finanças separa saldo e resultado no celular, e Leituras mantém uma ação de criação no estado vazio.

- 2026-12-04: no Início, a saudação deixa os detalhes para a área de atenção e indicadores sem histórico não desenham gráficos vazios. Na Agenda móvel, controles e orientação de rolagem ficam mais próximos da semana. A lista de tarefas usa moldura discreta; uma nota isolada ganha largura; e os metadados de lançamentos ficam mais compactos e legíveis.

- 2026-12-04: em Hoje, os resumos vazios são compactos e os títulos distinguem prioridade e próximo compromisso das listas do dia; links em formato de botão seguem a aparência dos demais botões. Em Finanças, o seletor de seção também atende larguras intermediárias e uma carteira sem valores apresenta primeiro o cadastro de ativos. Textos secundários nas áreas revisadas ganham contraste no tema escuro.

- 2026-12-04: em Finanças, os controles de mês compartilham uma linha em telas estreitas e o seletor de seção ocupa a largura disponível. Títulos de painéis usam texto de tamanho normal e as ações de exclusão no extrato e nas contas têm rótulos explícitos, para facilitar a leitura e o toque.
