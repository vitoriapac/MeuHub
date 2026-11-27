# Plano: evolução integrada do MeuHub

Origem: recomendações da análise de 27/11/2026, integralmente autorizadas pelo usuário. Base d6fe25d. O plano anterior de modularização está concluído e preservado no histórico.

## Restrições globais

Português; reutilizar DESIGN.md e componentes existentes; conteúdo antes de ferramentas/configurações; filtros e criação próximos dos itens. Scripts clássicos, sem framework, build ou dependências novas. Preservar dados antigos, backup, sync, privacidade, rascunhos e identidade visual. Não inferir datas históricas ausentes nem apresentar previsão como saldo garantido. Cada tarefa entrega código, testes focados e relatório; executar suíte completa ao integrar. Sem publicar ou enviar mensagens externas. Trabalho na branch isolada codex/evolucao-integrada.

## Tarefas e dependências

### Task 1: Notas contextuais.

Priorizar notas vencidas; Mostrar mais; reagendar no contexto preservando a origem e rascunhos. Arquivos core/main e testes focados. Verificar quarta nota, arquivada, mudança de data e conta. Sem dependências.

### Task 2: Projetos: histórico e revisão de parados.

Registrar completedOn ao transitar para concluído; antigos sem data ficam explícitos. Reabertura limpa data atual (histórico auditável existente), nova conclusão grava data local. Revisão de projetos ativos sem próximo passo disponível permite escolher tarefa, definir reviewDate, arquivar; respeitar revisão futura. Validar datas em backup, merge e telas. Depende 1 pelos arquivos compartilhados.

### Task 3: Hipóteses de compra.

Guardar parâmetros locais separados por UID, recalcular ao abrir; validar conta removida e data passada sem substituição silenciosa. Não criar lançamentos. Seguir tasks/avaliacao-notas-cenarios-retrospectiva-2026-11-27.md. Depende 2 por integração.

### Task 4: Retrospectiva mensal.

Seção sob demanda em Hoje, perto da revisão semanal, resumo até hoje e nota pessoal explícita. Tarefas dd, leituras df, registros de hábitos, projetos completedOn conhecidos; finanças opcionais com sumAbated. Cobertura de dados arquivados/sem data explícita. Depende 2 e 3 (arquivos).

### Task 5: Distribuição semanal por capacidade.

Seleção de tarefas executáveis, intervalo de 7 dias, prévia com disponibilidade/carga/duração. Confirmar só se origens e agenda não mudaram; preservar prazos, recorrências e itens sem encaixe. Reutilizar bulkPlan/dayLoad/autoSlot. Depende 4 (arquivos).

### Task 6: Dependências de tarefas.

blockedBy por IDs, impedir ciclos e autovínculo; espera continua explícita. Conclusão do bloqueador sugere revisar, sem retomar automaticamente. Remoção/arquivamento do bloqueador mostra referência indisponível; backup e merge seguros. Depende 5.

### Task 7: Hábitos em dias específicos e pausas.

Manter diário/meta semanal existentes, adicionar dias previstos e pausa por intervalo, preservar logs e versões de regra por vigência. Datas não previstas não contam como falhas. Cobrir Hoje/Início, histórico/sequência, backup e merge. Depende 6.

### Task 8: Consultas favoritas.

Guardar filtros de tarefas, lançamentos e notas; aplicar perto dos filtros existentes; dados locais por UID com indicação explícita. Referências removidas não ampliam silenciosamente a consulta. Sem copiar registros. Depende 7.

### Task 9: CI: colisões globais.

Verificar nomes de funções globais duplicados e colisões lexicais entre scripts reais do index em ordem, sem executar o app ou dependências externas. Detectar colisão em fixture e ignorar funções internas/strings/comentários. Integrar ao CI. Depende 8 apenas para gate final de todos os scripts.

### Task 10: Integração, revisão visual e recuperação.

Documentação atualizada; node --test tests/unit.test.js, novos testes significativos, node tests/run.js, bump-version --check, diff --check; capturas desktop/mobile/200% e revisão independente. Executar roteiro real apenas com ambientes de teste disponíveis, registrar o limite efetivo. Depende todas.


## Estados transversais

Vazio, um/muitos/nomes longos; datas passadas e limites de mês; offline; falha de armazenamento; edição concorrente; conta trocada; item removido/arquivado; privacidade; teclado, texto ampliado, temas. Interações reutilizam estados do sistema existente.

## Cobertura externa

Ensaios em aparelhos físicos/Firebase real exigem aparelhos e contas exclusivas de teste; não usar contas pessoais ou inventar resultados. O roteiro existente permanece a fonte para execução e registro.
