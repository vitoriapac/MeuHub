# Meu Hub

Site publicado: **https://vitoriapac.github.io/MeuHub/** (GitHub Pages, branch `main`, pasta raiz).

Um painel pessoal brasileiro que reúne **planejamento do dia**, **controle financeiro completo**, **hábitos e rotinas**, **anotações/diário/leituras** e **companhia de fundo** (Spotify e clima) em um só lugar — funcionando no navegador ou instalado como aplicativo (**PWA**) no celular e no computador.

---

## Documentação do Projeto

| Documento | Conteúdo |
|---|---|
| **[README.md](README.md)** | Visão geral, funcionalidades, atalhos, configuração do Firebase, execução local e testes. |
| **[ARCHITECTURE.md](ARCHITECTURE.md)** | Arquitetura detalhada: carga dos módulos, estado `S`, `localStorage`, mescla de 3 vias (`merge3`), PWA/Service Worker e motor de testes CDP. |
| **[SPEC.md](SPEC.md)** | Especificação técnica, regras de código, limites operacionais, decisões arquiteturais e os cenários de teste. |
| **[PRODUCT.md](PRODUCT.md)** | Visão de produto, usos principais, posicionamento, voz da marca e princípios. |
| **[DESIGN.md](DESIGN.md)** | Sistema de design ("A Escrivaninha Serena"), tipografia (`Outfit` e `Instrument Serif`), paletas de cores, tokens semânticos e padrões de interface. |

---

## Principais Funcionalidades

### 1. Planejamento e Produtividade

A prévia da distribuição semanal destaca dias com pouca margem e explica os itens sem encaixe. Sugestões em Hoje e na Agenda mostram os critérios considerados. Na revisão semanal, a conferência financeira reúne itens que precisam de atenção quando a opção de finanças está ativa.

As análises financeiras podem comparar a projeção cadastrada com um cenário de gastos variáveis e informam a cobertura usada. Em Leituras, o registro opcional das páginas de hoje permite estimar o ritmo com registros de dias diferentes; sem base suficiente, a tela mostra apenas as páginas restantes. O Diário informa o tamanho da amostra e o período das comparações, sem atribuir causa.
- **Início personalizável:** painel de saudação com arte por período do dia, relógio e saudação atualizados automaticamente e atalhos de captura rápida, card opcional para lista de compras fixada, resumo do dia com anel de progresso, gráficos sparkline de 7 dias, linha do tempo interativa (6h–22h), botão **Companhia** (liga/desliga Spotify + Clima com um clique) e 15 cards reordenáveis.
- **Captura rápida de despesas:** ao digitar uma descrição igual à de uma despesa anterior, sugere a categoria e a conta usadas no registro mais recente. Confira os campos antes de adicionar; escolhas manuais são preservadas.
- **Hoje e Carga do Dia:** caixa de entrada, revisão semanal com pendências, próximos passos escolhidos nos projetos, notas e metas com data de revisão, além dos hábitos, planejamento individual para a próxima semana, prioridades, alertas e cálculo de capacidade. As sugestões consideram a capacidade e um horário livre; podem ser dispensadas até o próximo carregamento. A captura mantém seus campos ao alternar tipos. Planejar uma tarefa não altera seu prazo; em Tarefas, o planejamento em lote permite selecionar, revisar e desfazer a operação. Tarefas recorrentes são planejadas individualmente. A ação **Adiar para amanhã** altera o prazo para o dia seguinte e retira a tarefa de Hoje.
- **Rotina (Manhã e Noite):** passo a passo guiado configurável com registro de dias seguidos. Na manhã, a visão do dia reúne compromissos, carga e hábitos disponíveis antes da escolha de tarefas.
- **Tarefas, Agenda e Metas:** visualização de tarefas em **Lista** ou **Semana por turnos** (Manhã, Tarde, Noite e Qualquer hora) com arrastar e soltar, prioridades, subtarefas, recorrência, captura para caixa de entrada ou tarefa com data planejada independente do prazo, encaixe individual em Hoje e metas com acompanhamento por quantidade ou tarefas. Em Metas, use **Nova meta** para acessar o formulário ao final da página; edição e opções de acompanhamento ficam depois do conteúdo de cada meta; o próximo passo pode ser planejado para hoje sem alterar seu prazo. Na agenda diária, **Ações dos compromissos do dia** reúne edição, exclusão e ações das tarefas em botões maiores, inclusive para eventos curtos ou simultâneos.
- **Hábitos e Pomodoro.** Escolha uma frequência diária, dias específicos ou uma meta de 1 a 7 vezes por semana. Consulte os registros em períodos de sete dias e marque pausas nas opções do hábito. A grade preserva as marcações e usa a regra vigente em cada data. Início e Hoje mostram separadamente os hábitos previstos para hoje e as metas semanais. O Pomodoro oferece 25 minutos de foco e 5 de pausa.

Ao fim de um período de foco, escolha concluir a tarefa, fazer uma pausa, continuar o foco ou parar. Um Pomodoro aberto precisa ser encerrado antes de iniciar outro. Em Hoje, **Replanejar meu dia** também inclui tarefas cuja data planejada ficou no passado; as escolhas preservam os prazos.

Em telas estreitas ou com texto ampliado, os atalhos que não cabem na barra inferior ficam em **Mais**. O resumo diário pode ser dispensado em **Hoje** ou **Lembretes**, onde as pendências continuam disponíveis para consulta.

Em **Tarefas → Configurações e ferramentas → Distribuir tarefas na semana**, selecione as tarefas e a data inicial. A prévia mostra janelas, carga, capacidade e horários para sete dias. A distribuição tenta encaixar primeiro os prazos em aberto e usa 30 minutos quando a duração está ausente. Tarefas recorrentes e com horário fixo ficam fora. Ao confirmar, os prazos e os itens sem encaixe mantêm seus dados anteriores. Use **Desfazer** para reverter os encaixes do lote.

### 2. Finanças Pessoais (7 abas + Relatório Anual)

Na prévia de importação, o filtro por situação ajuda a localizar decisões e possíveis duplicatas; ele não restringe as linhas consideradas na confirmação. A prévia de parcelamento mostra o vencimento da fatura e a referência do orçamento por mês. No mês atual, os orçamentos também mostram uma referência diária após os valores agendados, sujeita a gastos irregulares. A composição do patrimônio pode ser aberta no próprio resumo.

A Visão geral reúne pendências de contas, faturas, compras possivelmente duplicadas e diferenças de saldo, com acesso às origens. Na conferência dos lançamentos do mês do extrato, a diferença é atualizada e há retorno à comparação. A simulação de compra considera também recorrências e contas fixas vinculadas; pagamentos de fatura não agendados, contas sem vínculo e despesas não cadastradas permanecem fora. O horizonte da simulação termina em até cinco anos. Em Contas e recorrentes, é possível escolher uma data para rever cada assinatura; o aviso permanece até a data ser alterada ou removida, enquanto a assinatura estiver ativa.

Na previsão, abra **Ciclo entre recebimentos** para consultar as movimentações entre duas entradas futuras da conta principal. Em Contas, a conferência também aceita um intervalo de datas; ela apresenta os saldos registrados e usa a comparação bancária quando disponível para a data final. Em cada grupo de parcelas, a simulação de antecipação mostra o valor informado, a economia ou custo e as faturas afetadas, sem alterar registros. Em Orçamentos e metas, metas de economia podem ter data e conta de referência, com sugestão mensal informativa; a referência semanal e a preparação do mês seguinte também são opcionais. O histórico de assinaturas considera somente lançamentos vinculados e informa a cobertura. A importação resume novos, associados, ignorados e pendentes antes da confirmação.

Após conferir um saldo bancário, você pode guardá-lo como referência e iniciar a próxima conferência no dia seguinte. A previsão lista contas sem vínculo e faturas que precisam de atenção, com retorno à visão geral. Os limites mensais podem ser comparados em lote antes de aplicar, inclusive quando sugeridos pela média histórica. Nas recorrências, a revisão de variação usa somente lançamentos vinculados e exige escolha explícita do novo valor. O acompanhamento de despesas compartilhadas reúne as partes por despesa e permite confirmar recebimentos individuais.

O histórico de importações permite remover lançamentos criados que continuam intactos e sem vínculos conhecidos, além de restaurar suas cópias originais. Essa remoção não desfaz alterações no saldo inicial, regras, contas ou associações anteriores: confira os efeitos exibidos. Mudanças de outro aparelho podem chegar depois da remoção; volte ao histórico após sincronizar. O registro definitivo de antecipação de parcelas ainda não está disponível; o simulador não altera lançamentos.

No histórico, selecione os lançamentos intactos que deseja remover; a confirmação verifica novamente se continuam elegíveis. Se um vínculo posterior chegar após uma remoção, a Visão geral oferece acesso ao histórico para restaurar o original e conferir. Em cada recorrência, sugestões com a mesma descrição, tipo e conta podem ser vinculadas manualmente em lote. A revisão do mês reúne acesso aos saldos, lançamentos e faturas antes da destinação da sobra.

A seção **Para conferir**, na Visão geral, também aponta conflitos de sincronização em Finanças e leva à escolha das versões em Backup. O aviso inclui todas as contas, mesmo quando uma conta está selecionada.

Os acertos compartilhados usam uma identificação por divisão para reduzir duplicações entre aparelhos com esta versão. Atualize todos os aparelhos antes de registrar o mesmo acerto offline; uma versão antiga pode criar outro lançamento. Depois da reconexão, confira possíveis conflitos em Backup.

- **Lançamentos** é a tela inicial de Finanças no primeiro acesso. O Meu Hub lembra a última aba aberta neste aparelho. Busque os registros acima da lista. Abra **Filtros** para ajustar o escopo, que continua visível quando os filtros estão recolhidos. Use **Novo lançamento** para criar, e selecione a descrição de um registro para editar. Em telas largas, o detalhe abre ao lado da lista. No celular, use **Voltar ao extrato** para retornar ao registro. Use **Mais opções** para parcelar uma despesa. Em **Modelos de movimentação**, salve atalhos para aportes e transferências neste aparelho. Escolha um modelo para preencher as contas e a meta, confira a data e informe o valor. Os painéis de parcelas futuras e despesas compartilhadas ficam abaixo da lista.
- **Visão geral** reúne saldo atual, resultado realizado no período, próximos vencimentos e fluxo de caixa do mês. Abra **Calendário de compromissos** para comparar as semanas e abrir cada lançamento. Em **Até o próximo recebimento**, veja quanto está livre para gastar após os compromissos e a reserva mantida na conta principal. O traço contínuo do gráfico mostra o realizado, e o tracejado mostra a previsão com as movimentações cadastradas. Para a estimativa até o próximo recebimento, escolha a conta principal em **Contas e recorrentes → Saldos das contas**. O detalhamento informa o saldo inicial e as movimentações consideradas. A estimativa inclui despesas até o dia do recebimento. Entradas desse dia, faturas sem pagamento agendado, contas sem vínculo de pagamento e gastos ainda não cadastrados ficam fora. Confira possíveis duplicatas entre contas fixas e lançamentos. O alerta de saldo negativo usa a previsão consolidada para os próximos 14 dias. Abra **Compromissos dos próximos meses** para consultar parcelas, contas fixas e recorrências pelo mês do lançamento ou vencimento cadastrado.
- **Análises** agrupa categorias, evolução e projeções. Use o ranking para ver os lançamentos de uma categoria. A comparação do mês em curso usa o intervalo equivalente do mês anterior. O fluxo de caixa tem projeções para 30, 60 e 90 dias. A aba também inclui a cascata de receitas e despesas e a correlação entre humor e gastos. No fim da aba, use o simulador de compras ou abra **Simular um mês apertado** para testar atraso do próximo recebimento, despesa inesperada ou redução do próximo aporte agendado.
- **Orçamentos e metas** separa gastos registrados do valor agendado e mostra o que restaria do limite por categoria. Ao criar um lançamento na categoria **Reserva**, o MeuHub registra um aporte. Em **Novo lançamento → Registrar investimento**, é possível registrar aportes, resgates e rendimentos, vincular uma meta e indicar onde está o valor. Uma transferência entre contas já cadastradas aparece uma vez no extrato. Para reservar parte de uma conta, escolha a mesma conta nos dois campos. Abra um registro antigo e use **Revisar como investimento** para conferir, confirmar e, se necessário, desfazer a classificação. A reserva de emergência mostra meses cobertos, quando há histórico de despesas, e o progresso da meta mensal de aporte. No fechamento, confira pendências, possíveis duplicatas, faturas e movimentações de investimento. A sobra realizada tem um limite consolidado por mês, mesmo ao filtrar uma conta. Destinações são registradas no histórico e podem ser revertidas por ele. Se dois aparelhos destinarem além da sobra enquanto estiverem offline, a tentativa sem saldo fica sinalizada para conferência.
- **Contas e recorrentes** separa saldos, cartões e faturas, vencimentos e cobranças recorrentes. Use as ações de pagamento, conciliação ou edição junto aos registros. Em **Conferir saldo com extrato**, compare o saldo informado pelo banco com os lançamentos até a mesma data. A diferença oferece acesso à conferência e um ajuste do saldo inicial com confirmação. Com zero ou um cartão, os cartões e os vencimentos ficam lado a lado quando há largura. Os formulários de cadastro ficam depois das listas. Use **Repetir até** para encerrar uma recorrência ou conta fixa em uma data, inclusive na agenda e nas projeções. Em **Despesas parceladas → Parcelar despesa**, informe o total, a primeira data e a quantidade de parcelas para revisar os valores e as datas antes de salvar. Em **Gerenciar parcelas**, consulte as faturas, ajuste parcelas em aberto, registre estornos e cancele parcelas futuras. Use **Gerenciar recorrência** para pular o mês, pausar até uma data ou encerrar.
- **Investimentos** apresenta posição, alocação, proventos e evolução da carteira. A atualização de cotações fica junto ao resumo. Informe a conta na qual o ativo já está incluído para evitar duplicação no patrimônio registrado da Visão geral. A evolução histórica usa saldos e posições registradas e informa quando a cobertura é parcial. Cadastros, ferramentas de cálculo e preferências ficam abaixo.
- **Regras e importação** permite revisar um extrato CSV, confirmar a conta de destino, ajustar categorias e associações e conferir duplicatas antes de importar. Compare a linha bancária com a parcela, recorrência, pagamento, aporte ou resgate já cadastrado e confirme a associação para preservar o lançamento. As regras automáticas, a manutenção de dados e o arquivamento ficam depois da área de importação.
- **Relatório anual** abre pelo seletor **Ano**. Filtre por conta e exporte em CSV os totais de receitas, despesas, aportes, resgates e rendimentos.

### 3. Conhecimento, Bem-Estar e Recursos Globais

Notas abre em leitura. Use **Editar** para formatar e salvar, ou **Opções** para fixar, revisar, trocar a cor ou arquivar. Rascunhos de edição e da captura de Tarefas ficam neste aparelho, por conta, até salvar ou descartar. Se a nota original mudar durante a edição, é possível guardar a versão local como uma nova nota.

Em **Tarefas**, **Finanças → Lançamentos** e **Notas**, abra os filtros e use **Salvar filtros atuais** para criar uma consulta favorita. A consulta fica neste navegador, separada por conta e fora do backup. **Aplicar** usa o período em exibição. Se uma referência tiver sido removida, o app avisa e mantém os filtros em uso.
- **Notas, Diário, Humor e Leituras:** notas fixáveis com checklist e modelos agrupados em **Usar modelo**, listas de compras com quantidades, edição, duplicação, compartilhamento, orçamento estimado, histórico de compras e sugestões de itens, atalhos para notas fixadas, recentes e para revisitar, além de sugestões por etiqueta ou ligação, diário com perguntas guiadas e retrospectiva do ano, registro de humor e estante de livros/cursos/filmes/séries.
- **Conexões (`links2`) e Etiquetas:** qualquer item do hub pode ser conectado a outro (ex.: ligar uma tarefa a uma nota ou meta) e filtrado por `#etiquetas`.
- **Paleta de Comandos (`Ctrl+K`) e Busca Global:** navegue, execute ações ou encontre qualquer item instantaneamente.
- **Segurança dos Dados:** proteção na abertura e importação de dados inválidos, alertas de tarefas e conflitos de agenda com opção de ocultar até amanhã, resumo e estado detalhado da sincronização em Backup, Desfazer/Refazer (`Ctrl+Z` / `Ctrl+Y`, até 30 passos), Lixeira com retenção de 30 dias, até 8 versões locais, limitadas pelo espaço disponível, e exportação/importação JSON.
- **Modo Privacidade:** botão do olho na barra superior mascara valores em `R$` e borra textos de notas e do diário. Campos financeiros permanecem mascarados até receberem foco para edição, inclusive nos formulários do fechamento, das parcelas e dos cartões.

---

## Instalar como Aplicativo (PWA)

O Meu Hub pode ser instalado no celular ou no computador e abre em janela própria, sem barra de endereço, funcionando mesmo sem internet:

- **Android / Chrome / Edge (PC):** abra **Aparência → Aplicativo (PWA)** e clique em **Instalar aplicativo** (ou use o ícone de instalar na barra do navegador).
- **iPhone / iPad (Safari):** toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.
- **Sem rede:** após o primeiro acesso com login, a PWA pode reabrir com os dados locais e as ilustrações de manhã, tarde e noite. O navegador escolhe entre duas larguras em WebP.
- **Atalhos no ícone do app:** segure o ícone instalado para abrir direto **Hoje**, **Nova tarefa**, **Novo gasto**, **Agenda** ou **Finanças**.

---

## Atalhos de Teclado

*(Podem ser desativados em **Aparência → Acessibilidade e teclado**)*

| Tecla | Ação |
|---|---|
| `Ctrl + K` | Abrir a paleta de comandos |
| `/` | Buscar em tudo |
| `Ctrl + Z` / `Ctrl + Y` | Desfazer / Refazer última alteração |
| `N` | Nova nota |
| `T` | Nova tarefa |
| `E` | Novo compromisso |
| `D` | Captura rápida de despesa |
| `C` | Abrir captura rápida |
| `1` a `9` | Abrir link configurado com o respectivo atalho |
| `?` | Mostrar atalhos |

---

## Configurar o Firebase (uma vez)

O site só abre depois de entrar com o Google. Os dados são sincronizados entre aparelhos pelo Firebase (Authentication + Firestore). Enquanto `FB_CONFIG` estiver vazio em [`js/sync.js`](file:///c:/Users/vitor/Documents/MeuHub/js/sync.js), o site abre direto e guarda os dados só no navegador.

1. Acesse https://console.firebase.google.com → **Criar um projeto** → nome `MeuHub`. O Google Analytics pode ficar desativado.
2. Na página inicial do projeto, clique no ícone **Web** (`</>`) → apelido `Meu Hub` → **Registrar app** (não marque o Firebase Hosting).
3. Copie o objeto `firebaseConfig` que aparece (`apiKey`, `authDomain`, `projectId`…) e cole em `FB_CONFIG` no [`js/sync.js`](file:///c:/Users/vitor/Documents/MeuHub/js/sync.js), no lugar de `null`. Esses valores são públicos: a proteção está nas regras do passo 6.
4. Menu **Criação** → **Authentication** → **Vamos começar** → **Google** → **Ativar** → escolha o e-mail de suporte → **Salvar**.
5. Ainda em Authentication → **Configurações** → **Domínios autorizados** → **Adicionar domínio** → `vitoriapac.github.io`.
6. Menu **Criação** → **Firestore Database** → **Criar banco de dados** → local `southamerica-east1 (São Paulo)` → **modo de produção**. Na aba **Regras**, troque tudo por:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /data/users/{uid}/{doc} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```

   e clique em **Publicar**. Cada pessoa só lê e grava os próprios dados.

---

## Arquivos e Manutenção de Cache

[`index.html`](file:///c:/Users/vitor/Documents/MeuHub/index.html) contém a casca HTML e os links. A aparência fica em [`css/style.css`](file:///c:/Users/vitor/Documents/MeuHub/css/style.css) e o código em `js/`, um arquivo por área (`core`, `sync`, `financas`, `financas-import`, `financas-invest`, `recursos`, `inicio`, `main`), carregados nessa ordem. Consulte [ARCHITECTURE.md](ARCHITECTURE.md) e [SPEC.md](SPEC.md) para detalhes.

**Ao publicar mudanças em `css/` ou `js/`**, execute `node scripts/bump-version.js` para atualizar em sincronia o `?v=` de todos os links no [`index.html`](file:///c:/Users/vitor/Documents/MeuHub/index.html) e a constante `VER` em [`sw.js`](file:///c:/Users/vitor/Documents/MeuHub/sw.js) para a mesma versão (ex.: `?v=20261120`), validando também que nenhum asset ficou de fora. O Cenário 10 e o Cenário 12 de `tests/run.js` verificam essa sincronia automaticamente.

---

## Rodar Localmente e Testar

```bash
# Servir localmente em http://localhost:8080
python -m http.server 8080

# Executar os testes unitários rápidos (~100 ms)
node --test tests/unit.test.js
node --test tests/globals.test.js
node --experimental-vm-modules scripts/check-globals.js

# Executar os cenários de teste ponta a ponta (Node 24+, sem dependências)
node tests/run.js

# Filtrar um cenário específico durante o desenvolvimento
node tests/run.js --filter=financas
```

Os testes unitários (`node --test tests/unit.test.js`) validam funções puras em ~0,1 s, e o executor [`tests/run.js`](file:///c:/Users/vitor/Documents/MeuHub/tests/run.js) abre o site em um Chrome ou Edge headless com Firebase simulado e valida login, sincronização por domínio, mescla entre aparelhos, troca de conta, saída, modo sem internet, integridade de emojis UTF-16, todas as 20 telas e 7 abas de finanças, cache-busting, rede lenta, falhas de armazenamento, gravação concorrente, PWA/Service Worker e cenários de regressão de segurança, privacidade, acessibilidade e desempenho. Se o navegador não for encontrado automaticamente, defina a variável de ambiente `CHROME_PATH`.

O verificador de nomes globais compila em modo módulo, sem executar, os scripts clássicos carregados pelo `index.html`. A gramática difere da usada pelo navegador, especialmente para declarações em blocos e combinações de `var` e funções. A análise também fica limitada a declarações estáticas e à estrutura atual do HTML, sem considerar atribuições dinâmicas ou distinguir tags de script em trechos inertes como `<template>`. Os cenários no navegador verificam o carregamento real.

### Arquivados e planejamento

A central **Arquivados** reúne notas, listas, tarefas, metas e projetos, permitindo buscar e restaurar sem perder vínculos ou histórico. Ao arquivar uma meta, as tarefas pendentes que ela acompanha diretamente, por ligação, projeto ou etiqueta são pausadas. Ao restaurar, permanecem pausadas as tarefas arquivadas individualmente ou por outra meta. Tarefas recorrentes arquivadas não geram novas ocorrências enquanto estiverem pausadas; prazos e horários são preservados.

Nas **Opções da tarefa**, escolha quais tarefas precisam ser concluídas primeiro. Em **Hoje**, confira dependências prontas para revisão ou que precisam de correção. Quando os bloqueadores estiverem concluídos, use **Retomar tarefa** para voltar a executá-la. Se um bloqueador for reaberto, a tarefa dependente volta a ficar bloqueada.

Na Agenda, configure uma ou mais janelas de horário para cada dia da semana. A primeira janela substitui o padrão de 8h a 22h; remover todas torna o dia indisponível, e “Usar padrão” recupera o horário inicial. A capacidade diária é um limite separado. As janelas são incluídas no backup e na sincronização.

Em Tarefas, os modelos criam cópias independentes com subtarefas e prazo opcional. Em Hoje, **Fechar o dia** abre a rotina noturna existente, que permite retomar o progresso.

Nas listas de compras, quantidade numérica, unidade e preços estimado e real por unidade são opcionais. Os preços são guardados em centavos e cada subtotal é arredondado para centavos; os totais indicam quando faltam dados. Ao registrar uma compra, confira valor, conta, data e categoria: cada confirmação cria uma despesa independente.

O simulador de compra no fim de **Finanças → Análises** compara débitos em conta ou parcelas no cartão com os lançamentos já cadastrados. No cartão, usa fechamento e vencimento cadastrados e informa que a conta escolhida é apenas para a simulação. Juros compostos incidem mensalmente sobre o valor total. A base exclui recorrências não lançadas e faturas sem pagamento agendado.

Use **Guardar hipótese** para nomear e guardar os parâmetros da compra neste navegador, separados por conta de acesso. As hipóteses ficam fora do backup e da sincronização. Ao abrir, o Meu Hub recalcula a comparação para a data de referência exibida e pede que você corrija uma data passada, uma conta removida ou um cartão removido. Guardar, abrir e remover hipóteses deixa os lançamentos e os saldos registrados intactos.

Nas recorrências de assinaturas, marque uma revisão para que ela apareça em Atenção; criar uma tarefa é opcional e não cria cobranças. Em Tarefas, a visão dos projetos reúne tarefas e despesas com o mesmo nome, além de notas e metas ligadas às tarefas.

Em Backup, o histórico mostra o tipo e horário de algumas alterações, sem nomes, conteúdos ou valores. Ele mantém até 100 eventos por até 90 dias e acompanha a sincronização da conta quando ela estiver ativa. Ao restaurar um backup, os eventos existentes são preservados e a restauração é registrada. O histórico não substitui o backup.

Em Backup, **Exportar áreas selecionadas** gera JSON das áreas escolhidas ou CSV de tarefas, eventos e lançamentos. A exportação seletiva não inclui vínculos de outras áreas nem serve para restaurar o aplicativo; mantenha o backup completo para recuperação. O CSV protege células de texto que poderiam ser interpretadas como fórmulas.

Em Personalizar menu, salve perfis de visualização com os cards e o menu atuais. Eles ficam neste navegador, separados por conta, fora do backup; ao trocar, o perfil ativo incorpora a configuração atual. Aplicar um perfil altera cards e menu, que usam a sincronização normal da conta. A escolha é sempre manual.

Em Tarefas, a alteração de prazo em lote é uma ação separada do planejamento: revise os prazos anteriores e confirme para aplicar. Planejamento e horários permanecem iguais; recorrências são alteradas individualmente. Na Agenda diária, sugestões de encaixe exigem confirmação e são invalidadas se a agenda mudar.

Ao registrar uma compra, também é possível associar uma despesa existente ainda não vinculada. Valores iguais são destacados para conferência; a associação não altera valor, conta, data ou categoria e não cria um novo lançamento.

Em compras parciais, escolha os itens da sessão antes de confirmar. O MeuHub avisa se os itens já foram usados em outra compra ou se há despesa sem vínculo com mesmo valor, data e conta; é possível associar a despesa ou confirmar uma nova compra. Se um item selecionado ou o lançamento escolhido mudar enquanto a tela estiver aberta, reabra a operação para conferir.

Na aba **Projetos**, crie agrupamentos com identidade própria, situação e datas opcionais. Ao concluir um projeto, a data padrão é a de hoje no aparelho. Informe uma data anterior se o trabalho terminou antes. Projetos antigos sem essa informação mostram **Data de conclusão não informada** até você preencher o campo. Reabrir limpa a data da conclusão atual. Conclusões e reaberturas entram no **Histórico de alterações** em Backup, que guarda tipos de ação e horários por até 90 dias. Arquivar e restaurar preservam a data de conclusão.

Vincule tarefas, metas, notas e despesas existentes sem copiá-las. Arquivar ou excluir o projeto preserva os itens; projetos excluídos podem ser recuperados da Lixeira. Os agrupamentos antigos por nome continuam disponíveis em Tarefas e não são convertidos automaticamente.

### Conferência de backup e revisão

Em **Backup**, use **Fazer cópia** para baixar ou compartilhar, **Conferir** para verificar a estrutura do JSON e **Recuperar ou restaurar** para recuperar dados. Mesclar combina os dados e prioriza a versão local em conflitos. Restaurar substitui os dados atuais. Os dois fluxos pedem confirmação depois de ler o arquivo. Faça um ensaio de restauração para verificar a recuperação completa. Em Projetos, selecione uma tarefa vinculada e ativa como próximo passo; a revisão semanal avisa se ela deixar de estar disponível. Notas e metas aceitam uma data opcional de revisão, mostrada na revisão semanal até o fim da próxima semana. As ações são manuais e as informações acompanham o backup e a sincronização.

Em **Hoje**, os próximos passos de projetos ativos aparecem com ações para abrir a tarefa ou incluí-la no dia. Se a tarefa já aparecer entre as atrasadas ou planejadas, o nome do projeto fica junto dela.

Em **Lembretes → Conferência financeira**, vincule contas de pagamento a contas fixas e compare compras da mesma lista com data, conta e valor iguais. Cada lançamento pode ser aberto individualmente. Confirmar compras distintas registra a conferência sem alterar os valores. Se o grupo mudar, ele volta à fila.

A conferência também oferece acesso aos lançamentos do mês ainda não marcados como conferidos. Na previsão até o próximo recebimento, contas fixas sem vínculo que vencem no período são indicadas com acesso à conferência. Em compromissos futuros, cada mês mostra subtotais por tipo.

Na revisão semanal, projetos sem próximo passo disponível oferecem ações para escolher uma tarefa vinculada, marcar uma data de revisão ou arquivar. Ao marcar uma data futura, o projeto sai das pendências até o dia escolhido. A data pode ser alterada ou removida em **Editar projeto**. Projetos com próximo passo disponível continuam acessíveis na revisão. As notas com revisão próxima mostram projetos e tarefas diretamente vinculados e permitem reagendar ou arquivar. A rotina noturna mostra a carga de amanhã em relação à capacidade. Em Backup, o roteiro de ensaio oferece um registro manual por conta neste navegador; ele não é sincronizado nem comprova que a restauração funcionou.

Em **Hoje → Retrospectiva mensal**, escolha um mês até o atual. Se o mês for um campo de texto, use `AAAA-MM`. O resumo conta tarefas, leituras, mídias e projetos pela data de conclusão e hábitos pelas marcações. O mês em andamento vai até hoje, e a seção indica os limites de cobertura dos registros. A opção **Finanças** da revisão semanal também controla os totais da retrospectiva. O resumo desconta estornos e exibe lançamentos agendados para depois de hoje em separado. **Criar nota sobre este mês** abre o editor na seção e guarda a nota pessoal em Notas. Trocar de mês fecha o editor e conserva o rascunho no navegador.

O roteiro de recuperação entre aparelhos usa uma conta exclusiva de teste e dados fictícios. Consulte o [ensaio de recuperação](tasks/ensaio-recuperacao.md).

### Leituras e filmes (Estante)

Em **Leituras e mídia → Estante**, livros concluídos aparecem em lombadas com largura proporcional às páginas (`r.pages`) e destaque para notas máximas (`★ 5`), e filmes e séries concluídos contam com **Prateleira de filmes e séries** alternável entre modo Pôster (`2:3`) e Lombadas, além da faixa superior **"Na cabeceira agora"** para acompanhar e concluir itens em andamento (`+10 pág.` / `+1 ep.` / `Concluir`). É possível buscar capas na Open Library (livros) e pôsteres na iTunes Search API pública com fallback na Wikipédia PT/EN (filmes e séries), ajustar manualmente a cor ou URL da imagem, filtrar por tipo (`Livros`, `Filmes`, `Séries`), ano ou nota, sortear o próximo título da fila **Quero** direto na coleção ou na estante e criar notas já vinculadas do painel de detalhes.

### Conferir conflitos entre aparelhos

Em **Backup → Sincronização entre aparelhos**, conflitos novos mostram o campo e os valores local e recebido. Escolha **Manter valor atual** ou **Usar valor recebido**. Se o campo mudou depois do conflito, o uso do recebido fica bloqueado para preservar a edição mais recente. Uma versão completa é guardada antes de resolver. A conferência fica neste aparelho, separada por conta, e não integra o backup exportado; as versões completas continuam disponíveis nas versões automáticas. O modo Privacidade oculta os valores da comparação.

Em Tarefas, **Visualização e filtros** mostra o escopo atual e reúne os filtros; a ordenação por prazo fica em Configurações e ferramentas, após a lista. Na Agenda, **Visualização** escolhe dia, semana ou mês, e **Novo evento** abre o formulário. O atalho E abre e foca a criação; editar um evento também abre o formulário. Na revisão semanal, **Escolher próximo passo** oferece as tarefas pendentes e ativas já vinculadas ao projeto. É possível trocar ou retirar a escolha sem sair da revisão.

### Esperas e conferência financeira

Em **Tarefas → Opções da tarefa → Aguardando retorno**, escolha a situação Aguardando, informe opcionalmente de quem ou do que depende e escolha a data de revisão. Prazo, planejamento e vínculos são preservados. A tarefa fica disponível no filtro Aguardando e na busca; sai das sugestões, do encaixe e da carga diária. Ela aparece na revisão semanal e, a partir da data escolhida, em Hoje e nos lembretes de tarefas quando ativados. **Retomar tarefa** a torna disponível novamente. Concluir uma recorrência não transmite a espera à próxima ocorrência.

Em **Finanças → Lançamentos → Filtros → Conferir este mês**, confira os registros do mês e da conta selecionados até hoje. Busca, categoria e tipo não restringem esse percurso. **Conferido, próximo** marca o registro e avança; **Ver depois** avança sem marcar. É possível pausar e retomar após recarregar neste aparelho. A posição é local, separada por conta de acesso e fora do backup; as marcações dos lançamentos acompanham backup e sincronização. Conferir não altera valores nem saldos. Se o lançamento mudar durante a conferência, será preciso conferir os dados atualizados.
