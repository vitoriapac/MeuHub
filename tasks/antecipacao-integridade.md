# Antecipação de parcelas: integridade entre aparelhos

## Situação atual

A antecipação existente é uma simulação e não cria ou remove lançamentos. O registro definitivo não foi integrado: seria inseguro excluir parcelas e inserir um pagamento sem alterar a forma como o app projeta e mescla essas operações.

Na mesclagem atual de `fin.tx`, uma exclusão em um aparelho e uma edição da mesma parcela no outro preservam a parcela editada. Se o primeiro aparelho também criou um pagamento de antecipação, a reconexão conserva o pagamento e a parcela. Um ensaio direto de `merge3` com parcela original de R$ 100, pagamento novo de R$ 80 e edição concorrente da parcela para R$ 105 retornou os dois registros. Duas antecipações offline com conjuntos sobrepostos também exigem uma regra de conflito comum aos aparelhos. Confirmar uma prévia ou guardar um snapshot apenas no aparelho não elimina esses casos.

## Contrato proposto para integração

1. Guardar eventos imutáveis de antecipação com ID único, IDs das parcelas, cópia dos dados efetivamente conferidos, data e conta do pagamento e valor em centavos. Guardar reversões como eventos independentes, sem apagar a operação original. Validar dados e preservar eventos em backup, restauração e sincronização.
2. Calcular uma projeção pura e determinística a partir de eventos, parcelas atuais e conflitos de sincronização. Comparar cópias de forma canônica; uma parcela ausente, editada ou com conflito não resolvido deixa a operação em conferência. Operações ativas que compartilham qualquer parcela ficam **todas** em conferência, sem aplicar nenhuma automaticamente. Reversões válidas retiram a operação da projeção, preservando registros e vínculos originais.
3. Saldo, faturas, orçamento, extrato, importação, relatórios e previsão devem consumir a mesma projeção. As parcelas originais permanecem recuperáveis; o pagamento antecipado só conta quando a operação estiver válida. A interface deve permitir conferir conflitos e reverter sem apagar edições posteriores.
4. Antes de confirmar, revalidar sessão, conta, parcelas, data, estado salvo e prévia; proteger gravação e falha de armazenamento. Uma decisão local ainda precisa ser reavaliada após qualquer mesclagem recebida.
5. Testar dois aparelhos offline com seleção igual e parcialmente sobreposta, edição ou exclusão concorrente de parcela, reversão concorrente, falha de gravação, reimportação idempotente, troca de conta, backup e restauração. Repetir cenários com cartão, fatura já paga ou agendada, conta corrente e valores com centavos. Resultado e conflitos devem convergir independentemente da ordem de reconexão.

Esta proposta precisa de implementação e revisão conjunta dos cálculos e da sincronização; ainda não constitui um registro funcional de antecipação.

## Base experimental

`advanceIntegrity` em `js/financas-parcelas.js` compara cópias canônicas das parcelas, detecta sobreposição entre operações, contas e parcelas ausentes ou duplicadas e conflitos conhecidos da sincronização. Seus testes cobrem reversão e alterações concorrentes. É apenas uma base de cálculo: não persiste operações, não resolve conflitos de eventos ou reversões e não altera os saldos. Não deve ser usada para confirmar pagamentos até cumprir integralmente o contrato acima e testar a convergência entre aparelhos.
