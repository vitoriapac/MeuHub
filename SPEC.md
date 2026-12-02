# Spec: Meu Hub

Status: **aprovado** (21/10/2026) · Atualizado: 22/10/2026, modularização (`tasks/plan.md`)

Atualização de 18/11/2026: o menu mobile usa barra de atalhos e painel agrupado; a captura de tarefas permite escolher data planejada separada do prazo; hábitos aceitam meta semanal e Finanças permite escolher uma conta principal para uma estimativa até a próxima receita. O plano em `tasks/plano-evolucao-meuhub-2026-11-18.md` registra o que ainda falta validar e implementar.

## Objetivo

Painel pessoal (tarefas, agenda, hábitos, notas, finanças, Spotify, clima…) que a dona do projeto e pessoas próximas usam no navegador, em vários aparelhos, cada uma com o próprio hub.

**Usuários:** a dona (Vitória) e família/amigos. Não é um produto público: não há suporte, cadastro aberto divulgado nem cobrança.

**Sucesso:**
- Entrar com um clique ("Entrar com o Google") e ver o próprio hub em qualquer aparelho.
- O que é feito num aparelho aparece nos outros sem passo manual.
- Nenhuma pessoa vê, recebe ou sobrescreve dados de outra, nem no mesmo navegador.
- Nada se perde: conflitos entre aparelhos são mesclados item a item e há backup local e em arquivo.

## Funcionalidades atuais (linha de base)

| Área | O que faz |
|---|---|
| Login | Tela inicial bloqueia o hub até entrar com Google (Firebase Auth). Sessão fica salva no aparelho até "Sair da conta". Sem `FB_CONFIG`, o site abre direto, só local. |
| Sincronização | Estado do hub em `data/users/<uid>/` dividido por domínio (`hub-d-<dom>-0..n`, `v: 2`) + `hub-meta` no Firestore (com leitura compatível de `hub-0..n`, `v: 1` e limpeza de documentos órfãos), em pedaços de 300 mil caracteres. Envio 2 s após a última mudança, com transação que verifica a revisão e grava apenas os domínios alterados junto com `hub-meta`; escuta só `hub-meta`. Mescla de três vias (`merge3`) quando dois aparelhos mudam e reconexão automática quando a internet volta (`online`). |
| Troca de conta | Dados locais da conta anterior guardados em `hub-acct-<uid>` e restaurados quando ela volta. |
| PWA / Offline | Manifesto (`manifest.webmanifest`), ícones em `img/`, Service Worker (`sw.js`) que guarda a casca e a fonte para abrir sem internet, painel de instalação em Aparência e atalhos de URL (`?v=...`, `?qa=...`). |
| Menu | Início, Hoje, Rotina, Lembretes, Agenda, Tarefas, Projetos, Metas, Hábitos, Notas, Arquivados, Leituras, Diário, Links, Etiquetas, Finanças, Aparência, Backup, Lixeira, Personalizar menu (20 telas). |
| Cards do Início | 5 cards ativos por padrão (`linha`, `todo`, `agenda`, `habs`, `fin`) + 10 opcionais (Frase do dia, Spotify, Clima, Produtividade, Links rápidos, Notas recentes, Revisão semanal, Histórico, Humor, Metas). Botão **Companhia** liga/desliga Spotify e Clima juntos com um clique. |
| Spotify | Link de playlist/álbum/faixa → player oficial embutido (`open.spotify.com/embed`), carregado só ao clicar. |
| Clima | Busca de cidade ou localização → Open-Meteo (sem chave). Só coordenadas saem do aparelho. |
| Backup | Baixa/compartilha/importa JSON, com diagnóstico de espaço por área e recuperação de cópia local e versões automáticas via `IndexedDB` (`meuhub-db` com compactação `gzip`), além de arquivamento anual para Finanças e Diário (`fin-archive-<ano>` e `dia-archive-<ano>`). A importação válida substitui o estado atual após guardar uma versão local; se não conseguir preservá-la, interrompe a operação. |

## Planejamento e revisão

- **Tarefas.** A distribuição semanal apresenta sete dias de prévia, respeita janelas, duração, capacidade, compromissos e prazo e confirma apenas os encaixes ainda válidos. As dependências mantêm a tarefa fora da execução até que todos os bloqueadores estejam concluídos e a retomada seja confirmada. Reabrir um bloqueador suspende a execução novamente.
- **Projetos e notas.** A conclusão usa a data real informada. Projetos parados podem ser revistos em data escolhida. As notas de uma tarefa, projeto ou meta priorizam revisões vencidas e permitem reagendar junto ao item.
- **Hoje.** A retrospectiva mensal reúne os registros disponíveis até hoje, identifica lacunas de cobertura e oferece uma nota de reflexão editável. Tarefas, leituras, mídias e projetos entram pela data de conclusão. O resumo financeiro é opcional e segue a configuração de Privacidade.
- **Hábitos.** Dias específicos e pausas têm vigência por data local. A frequência semanal usa de segunda a domingo e ajusta o alvo pelos dias ativos. O histórico continua consultável pelas regras então vigentes.
- **Finanças.** A simulação de compra pode guardar seus parâmetros no aparelho, separados por conta. Ao reabrir, o simulador usa os lançamentos atuais e solicita correção se uma referência ficou indisponível.
- **Consultas favoritas.** Tarefas, Lançamentos e Notas guardam filtros no navegador, separados por conta. Aplicar uma favorita conserva o período em exibição. Uma referência removida impede a aplicação e mantém a consulta atual.

## Stack

- HTML + CSS + JS puro em **scripts clássicos** (`<script src>` em ordem, mesmo escopo global) em 31 arquivos. Sem build, sem npm, sem framework.
- Firebase JS SDK **compat 10.12.2** (app, auth, firestore) via `www.gstatic.com`, carregado só no site.
- Fonte Outfit local (`fonts/outfit-*.woff2`). APIs externas: Open-Meteo, Spotify embed, Brapi, AwesomeAPI, OpenLibrary, iTunes, Wikipédia.
- Hospedagem: GitHub Pages, branch `main`, raiz → https://vitoriapac.github.io/MeuHub/
- Projeto Firebase `meuhub-48efb` (plano Spark, gratuito). Firestore em `southamerica-east1`.

## Comandos

```
Rodar local:   python -m http.server 8080        (na pasta do projeto; abre http://localhost:8080)
Bump versão:   node scripts/bump-version.js      (sincroniza ?v= no index.html e VER em sw.js)
Publicar:      git push origin main               (Pages publica em ~1 min)
Testar:        node tests/run.js                  (CHROME_PATH se o navegador não for achado)
```

## Estrutura

```
index.html         → só o HTML da casca e os links, na ordem de carregamento
manifest.webmanifest → manifesto do PWA (nome, ícones, modo standalone e atalhos)
sw.js              → Service Worker (cache da casca e da fonte para abrir sem internet)
img/               → ícones do aplicativo (SVG, 192, 512, maskable e apple-touch-icon)
css/style.css      → toda a aparência (tema claro/escuro por variáveis)
js/core.js         → estado S, utilidades, telas base (tarefas, agenda, notas, temas), atalhos
js/projetos.js     → projetos, vínculos, custos e datas
js/habitos.js      → regras, registros e telas de hábitos
js/diario.js       → diário, humor, revisão anual e arquivamento
js/sync.js         → sincronização, Firebase, tela de login, troca de conta
js/financas.js     → Finanças (abas, contas, vencimentos, cartões, lançamentos, reserva, divisão de despesas)
js/financas-fechamento.js → revisão e fechamento mensal, destinações e reversões
js/financas-analises.js → gráficos, calendário, análises por categoria e comparação anual
js/financas-anual.js → relatório financeiro anual, exportação, arquivamento e restauração
js/financas-contas.js → contas, cartões, faturas e conferência de saldo
js/financas-fluxo.js → fluxo de caixa e simulação de cenários
js/financas-parcelas.js → cálculo e gestão de parcelas e estornos
js/financas-recorrencias.js → geração, detecção e gestão de recorrências
js/financas-simulacao.js → simulação de compras e hipóteses locais
js/financas-import.js → importação de extratos (CSV, OFX) e regras de categorização automática
js/financas-invest.js → módulo de investimentos (aportes, resgates, rendimentos, carteira, cotações, balanceamento, proventos, valuation)
js/menu.js         → navegação, menu e perfis de visualização
js/planejamento.js → carga, disponibilidade e distribuição de tarefas
js/captura.js      → captura rápida e integração com compras
js/desfazer.js     → histórico de desfazer e refazer
js/recursos.js     → acessibilidade e PWA
js/lixeira.js      → exclusões, retenção e restauração
js/busca.js        → busca global e paleta de comandos
js/datas.js        → campos de data no padrão brasileiro
js/conexoes.js     → vínculos e navegação entre registros
js/versoes.js      → versões automáticas locais e restauração
js/lembretes.js    → alertas, conferência financeira e resumo diário
js/leituras.js     → leituras, mídia, estante e capas
js/rotina.js       → rotina guiada, etapas e histórico
js/inicio.js       → Início, Spotify, clima, frase do dia, tour
js/main.js         → telas (V), render(), listeners centrais e inicialização — sempre o último
README.md          → visão geral, configuração do Firebase e uso
ARCHITECTURE.md    → arquitetura detalhada (módulos, estado S, merge3, PWA, testes)
SPEC.md            → esta especificação
PRODUCT.md         → visão de produto, usos principais e princípios
DESIGN.md          → sistema de design, tipografia, cores e padrões visuais
tests/run.js       → testes ponta a ponta com Chrome headless + Firebase simulado
scripts/bump-version.js → atualiza ?v= no index.html e VER em sw.js em sincronia
tasks/             → plano e tarefas do trabalho em andamento
.claude/launch.json→ servidor local do app Claude (não versionado)
```

## Estilo de código

Seguir o que o arquivo já faz: JS compacto, nomes curtos já estabelecidos (`S` estado, `render()`, `$()` seletor, `esc()` escapar HTML, `toast()` aviso), template strings para HTML, ações por `data-a` tratadas no listener central de `click`/`submit`, textos da interface em português.

```js
/* outra conta no mesmo aparelho: guarda à parte os dados locais da anterior (sem os snapshots locais) e traz os da nova */
function acctSwap(from,to){
 const ls=localStorage,ks=['hub-v1','hub-sync',AUDIT_KEY,PROFILE_KEY];
 const oldSnaps=ls.getItem(SNK),pack={};
 ks.forEach(k=>{const v=ls.getItem(k);if(v!==null)pack[k]=v});
 ...}
```

- Comentário de uma linha só para o **porquê**.
- Todo texto vindo do usuário ou de API externa passa por `esc()` antes de ir para `innerHTML`.
- Botões novos usam `data-a="acao"`, não `onclick`.
- Cores só por variáveis CSS (`--bg`, `--card`, `--ink`…), com tema claro e escuro.
- Código novo vai no arquivo da sua área em `js/`. Os arquivos compartilham o escopo global e carregam em ordem: um arquivo pode **chamar** função de outro carregado depois só dentro de funções que rodam mais tarde (clique, render). **Comando que roda no carregamento e usa algo de outro arquivo vai no fim do `main.js`** (ex.: `fbInit()`).
- Ao mudar qualquer `css/` ou `js/`, executar `node scripts/bump-version.js` para trocar o `?v=` de **todos** os links no `index.html` e a constante `VER` em `sw.js` para a data do dia (`AAAAMMDD`, com sufixo se publicar 2x no dia). Sem isso, o cache do GitHub Pages (~10 min) ou o Service Worker pode misturar arquivos novos e velhos.

## Estratégia de testes

Implementado em `tests/run.js` (T1):

- `tests/run.js` (Node 24, sem dependências): sobe um servidor estático do próprio Node que entrega `index.html`, `css/` e `js/` com Firebase simulado (nuvem e sessão em `localStorage`) no arquivo que tiver `FB_CONFIG`, e dirige um Chrome headless via DevTools Protocol. Arquivo linkado que não existe faz o cenário falhar.
- Cenários mínimos (complementados por cenários de regressão específicos — 246 cenários no total), cada um com `assert`:
  1. Sem login: tela de login visível e hub bloqueado (`inert`).
  2. Login → mudança → documentos `hub-meta` e `hub-0` gravados.
  3. Mudança vinda de "outro aparelho" é mesclada.
  4. Troca de conta A → B → A: B vê hub vazio, nuvens separadas, A recupera seus dados.
  5. Sair envia as últimas mudanças antes de desconectar.
  6. Sem internet: abre só local se já houve login (e a mudança offline chega à nuvem depois); senão, "Tentar de novo".
  7. Divisão em pedaços não corta emoji ao meio.
  8. Remove o token do antigo login pelo Google Drive (`hub-gd`).
  9. Todas as 20 telas do menu, cada aba das Finanças (mês e ano), o Início com todos os cards e a busca abrem sem erro de JS e sem tela vazia.
  10. Todo arquivo local tem `?v=`, todos com a mesma versão, e nenhum arquivo de `css/`/`js/` fica fora do `index.html`.
  11. Rede lenta: cada `.js` chega 700 ms depois do anterior; abrir com e sem login e sem internet não dá erro.
  12. PWA: `manifest.webmanifest` válido, ícones existentes, `sw.js` registrado e ativo com `VER` igual ao `?v=`, `<meta name="theme-color">` dinâmico e atalhos de URL (`?v=hoje`, `?qa=fin`).
- Login real com Google e regras do Firestore: checagem manual + consultas REST sem login (devem retornar `PERMISSION_DENIED`).
- Regra: correção de bug vem com cenário que falha sem a correção.

## Limites

**Sempre:**
- Rodar `node tests/run.js` e testar localmente antes de publicar.
- Manter o app funcionando sem `FB_CONFIG`.
- Executar `node scripts/bump-version.js` para trocar o `?v=` de todos os links e o `VER` em `sw.js` ao mudar `css/` ou `js/` (ver Estilo).
- Escapar com `esc()` todo dado externo exibido.
- Confirmar no site publicado depois de cada `push`.

**Perguntar antes:**
- Publicar (`git push`) qualquer mudança.
- Mudar o formato dos dados salvos (`S`, chaves do `localStorage`, caminhos do Firestore) — afeta dados existentes.
- Mudar as regras do Firestore ou a configuração do Firebase.
- Adicionar serviço externo ou biblioteca.
- Criar, juntar ou reordenar arquivos em `js/` (a ordem de carregamento faz parte do comportamento).
- Apagar dados de qualquer pessoa (local ou nuvem).

**Nunca:**
- Commitar segredos (chave secreta OAuth, contas de serviço). A config Web do Firebase é pública e pode ficar no código.
- Enviar dados de uma conta para o caminho de outra.
- Desligar a mescla ou o backup automático para "simplificar".
- Incluir rastreamento/analytics.

## Critérios de sucesso (verificáveis)

- [x] Site publicado carrega o Firebase sem erros no console e mostra "Entrar com o Google".
- [x] Leitura e escrita no Firestore sem login retornam `PERMISSION_DENIED`.
- [x] Os 12 cenários centrais e a suíte completa de regressão (246 cenários) passam com `node tests/run.js`.
- [x] Uma tarefa criada no computador aparece no celular da mesma conta em até ~1 minuto.
- [x] Tela de login e hub funcionam em 375 px de largura sem rolagem horizontal.

## Decisões

As questões em aberto da primeira versão deste SPEC foram resolvidas assim (22/10/2026):

1. **Quem pode entrar: qualquer conta Google.** Não há lista de e-mails. Cada pessoa cria o próprio hub, vazio, e as regras do Firestore garantem que ela só lê e grava `data/users/<seu uid>/`. Custo aceito: quem tiver o link usa a cota grátis do projeto Firebase, o que não pesa para um grupo pequeno. Rever se o link se espalhar ou se a cota apertar.
2. **Sem internet: abre só local** quando já houve login no aparelho (T3) e reconecta automaticamente ao receber o evento `online` do navegador.
3. **Testes no repositório:** `tests/run.js` (T1).
4. **Pendências da revisão:** resolvidas (T4).
5. **Login no celular: só pop-up, sem redirecionamento.** O `signInWithRedirect` não funciona de forma confiável quando o site (`github.io`) e o domínio de login do Firebase (`firebaseapp.com`) são diferentes: Safari e Chrome recente bloqueiam o armazenamento entre sites e o login volta sem usuário. A correção oficial exige Firebase Hosting ou domínio próprio, o que contraria a hospedagem no GitHub Pages. Se o pop-up for bloqueado, o site pede para permitir pop-ups. Rever se o site mudar de hospedagem.
6. **Modo artefato do Claude removido** (23/10/2026): a dona não usa mais o artefato; todo o código legado (`IN_CLAUDE`, `window.claude`, `DL`) foi removido do repositório.
7. **Modularização com scripts clássicos, não módulos ES** (22/10/2026): o código foi movido para arquivos por área sem reescrita (as mesmas linhas, conferido), mantendo a ordem original. `import`/`export` exigiria declarar as dependências entre ~2.000 linhas densas; pode ser um passo futuro, área por área.

## Questões em aberto

Nenhuma no momento.
