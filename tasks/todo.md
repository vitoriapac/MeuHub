# Tarefas: evolução integrada

Plano: [plan.md](plan.md). Autorização: seguir todas as recomendações de 27/11/2026.

- [x] T1 Notas contextuais: vencidas, paginação e reagendamento; teste de rascunho.
- [x] T2 Projetos: conclusão real e revisão de parados; backup e datas antigas.
- [x] T3 Hipóteses de compra locais: parâmetros, recálculo e isolamento.
- [x] T4 Retrospectiva mensal: fontes, cobertura e nota pessoal explícita.
- [x] T5 Distribuição semanal: prévia, capacidade, validação concorrente e confirmação.
- [x] T6 Dependências: ciclos, bloqueador removido e retomada explícita.
- [x] T7 Hábitos: dias, pausas, vigência e histórico preservado.
- [x] T8 Consultas favoritas: filtros e referências removidas, por UID.
- [x] T9 CI: detectar colisões globais sem executar scripts do aplicativo.
- [x] T10 Suítes completas, documentação, atualização da PWA e inspeção visual.
- [x] T10 Revisão final independente aprovada após as correções do commit `5de3f6b`.
- [ ] Ensaio com aparelhos físicos e Firebase real (execução condicionada a ambientes exclusivos de teste disponíveis).

## Validação da integração em 28/11/2026

- PWA `20261128`. `node scripts/bump-version.js --check` conferiu os 9 arquivos versionados. `node --check` conferiu 14 arquivos JavaScript e `git diff --check` passou.
- `node --test tests/unit.test.js` aprovou 42 testes. `node --test tests/globals.test.js` aprovou 8 testes. `node --experimental-vm-modules scripts/check-globals.js` conferiu os 8 scripts do `index.html`.
- `node tests/run.js` aprovou os 361 cenários no Chrome 158 com Firebase simulado. A suíte inclui carregamento offline, mesclagem, restauração isolada, retrospectiva, tarefas arquivadas e texto ampliado. Os dois novos cenários conferem que aplicar uma favorita preserva os dados gravados por outra aba e mantém a seleção e a data da distribuição semanal até a geração de uma nova prévia.
- Capturas inspecionadas em desktop e em telas de 390 e 320 px, nos temas claro e escuro. Em 320 px com texto a 200%, os hábitos passaram a distribuir os sete dias em mais linhas e os indicadores da retrospectiva passaram a uma coluna. O modo textual do seletor de mês foi simulado no Chrome. O Firefox, leitor de tela e aparelhos físicos ficaram fora da inspeção.
- O [ensaio de recuperação](ensaio-recuperacao.md) inclui as novas áreas. Os testes de restauração e sincronização usaram Firebase simulado. O roteiro real permanece pendente de aparelhos e contas exclusivas de teste.
