# Registro das melhorias — 03/12/2026

## Recuperação

- Roteiro: [ensaio de recuperação](ensaio-recuperacao.md).
- Ambiente automatizado: cenário `ensaio de recuperação restaura vínculos e saldo após mesclagem`, com Firebase simulado, passou nesta execução.
- Firebase real e aparelhos físicos: não executado. Requer dois aparelhos, duas contas exclusivas e uma publicação com a versão a validar. Registrar versão, aparelhos, navegadores, datas, resultados por etapa e eventuais falhas no momento do ensaio.
- Verificações desta entrega: 59 testes unitários e de globais; cenários direcionados de sincronização, foco, replanejamento, rascunhos, favoritos, recuperação simulada e percursos principais passaram. A suíte completa de navegador não foi executada nesta entrega.

## Análise dos usos e integrações

- Planejamento: Hoje já oferece modo foco e replanejamento; esta entrega amplia a retomada e protege a sessão de foco.
- Finanças: as melhorias recentes já incluem conferência de saldo, prévia de importação com filtros, simulação e explicações de escopo. Conferir sempre as faturas e contas não incluídas na previsão.
- Dados locais: rascunhos, consultas favoritas e hipóteses permanecem no navegador e fora do backup e da sincronização. Os textos ficam próximos desses recursos.
- Modelos: tarefas já têm modelos que criam cópias independentes; movimentações financeiras têm modelos locais. A observação do código não comprova frequência de uso nem justifica mais modelos por si só.
- Importação: CSV e OFX já permitem revisão de duplicatas e associações. A integração bancária depende do plano próprio de Open Finance e de uma decisão futura sobre viabilidade e privacidade; não foi ativada.
- Nos percursos com dados fictícios, as telas de Hoje, captura de despesa e Lançamentos foram inspecionadas em Chromium a 320 e 1.440 px. O indicador transitório de sincronização no celular ocupava espaço excessivo; a pendência comum aparece no botão Mais, enquanto erros e conflitos mantêm o aviso com acesso ao Backup.
- Nenhuma instrumentação ou coleta de dados de uso foi adicionada.

## Limites da avaliação

Os testes automatizados usam dados fictícios e Firebase simulado. As verificações de largura não substituem inspeção visual em aparelho físico nem uma avaliação completa de acessibilidade. A execução de recuperação real deve ser registrada separadamente.
