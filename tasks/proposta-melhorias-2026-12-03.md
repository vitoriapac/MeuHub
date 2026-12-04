# Melhorias do Meu Hub — proposta de execução

## Objetivo e abordagem

Melhorar confiança, retomada e clareza nos usos diários, preservando o funcionamento local-first e a organização existente. O conteúdo principal permanece antes das configurações, com ações frequentes perto dos itens.

Foram consideradas duas abordagens: criar um painel central novo para segurança e planejamento, ou melhorar os fluxos já existentes. A segunda é recomendada: evita duplicar informações e mantém as ações onde são usadas. Para foco, aproveitar o Pomodoro e o modo de foco atuais, em vez de criar outro cronômetro.

## Entregas

1. **Recuperação:** revisar o roteiro existente, preparar um registro objetivo dos resultados e executar o que for possível com ambientes isolados. O ensaio com Firebase real exige dois aparelhos e contas exclusivas de teste; não registrar execução sem evidência.
2. **Sincronização:** distinguir alterações pendentes, erro e conflitos não resolvidos no indicador já existente, com acesso à conferência em Backup. Não exibir dados privados no indicador nem apresentar conflitos como resolvidos. O estado normal deve ser discreto.
3. **Começar e terminar o foco:** aproveitar as ações e o modo de foco já presentes em Hoje. Proteger uma sessão em andamento contra substituição involuntária e oferecer, ao final, opções explícitas para concluir a tarefa, continuar ou parar. Não concluir automaticamente. Preservar o comportamento de pausa apenas de forma compatível com as escolhas exibidas.
4. **Retomada:** ampliar o replanejamento existente para incluir tarefas ativas cuja data planejada ficou no passado, mesmo sem prazo vencido. Permitir manter, reagendar ou retirar do planejamento, preservando o prazo. Tratar tarefas bloqueadas, aguardando, recorrentes e com horário sem modificar seus dados silenciosamente.
5. **Finanças:** revisar saldos e previsões mais usados e acrescentar explicações próximas dos números onde faltarem, com período, contas, inclusão e exclusão coerentes com o cálculo real. Não alterar regras de cálculo sem necessidade identificada.
6. **Dados locais:** revisar rascunhos, consultas favoritas e hipóteses e padronizar indicações junto aos recursos sobre aparelho, sincronização e backup conforme seu comportamento efetivo. Não mudar armazenamento ou sincronização automaticamente.
7. **Densidade:** verificar planejamento do dia, captura de gasto e consulta do mês em celular e desktop com dados fictícios; corrigir obstáculos concretos respeitando o sistema visual e o AGENTS.md.
8. **Padrões de uso e integrações:** registrar oportunidades observáveis em fluxos existentes, sem instrumentação ou coleta de dados pessoais. Avaliar modelos e importação a partir dos achados; manter Open Finance como decisão posterior, conforme o plano existente.

## Verificação

Testar os fluxos alterados com dados fictícios, incluindo falhas de gravação, recarga, privacidade, troca de conta e estados vazios ou conflitantes quando aplicáveis. Conferir teclado e telas estreitas e largas; executar testes relevantes, verificações do projeto e atualização de cache quando necessária. Informar claramente o que não pôde ser validado em Firebase real ou aparelhos físicos.
