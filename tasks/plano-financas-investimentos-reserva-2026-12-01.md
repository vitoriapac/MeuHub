# Finanças: investimentos e reserva

Objetivo: distinguir consumo, movimentação patrimonial e rendimento, mantendo os saldos e o histórico íntegros.

## Regras

- Aporte debita a conta de origem e aumenta a posição vinculada; resgate faz o inverso. Nenhum dos dois integra receitas ou despesas. Rendimento aumenta a posição e é informado separadamente.
- Quando a posição corresponder a uma conta cadastrada, usar uma transferência vinculada, sem criar outro lançamento para a mesma operação. A reserva pode ser uma destinação parcial de uma conta; não somar essa destinação ao patrimônio quando a conta já estiver incluída.
- A meta de reserva deve refletir operações vinculadas uma única vez. Saldos manuais e destinações de fechamento existentes exigem identificação explícita antes de associação: não presumir que um lançamento antigo corresponde a um depósito já registrado.
- Manter o histórico existente até o usuário revisar e confirmar cada conversão; apresentar possíveis correspondências, valores e efeito sobre contas, meta e relatórios. Oferecer reversão.
- Saldo disponível, posição, patrimônio e projeções devem informar escopo e data. Diferenciar resultado antes dos aportes de disponibilidade depois deles. Não somar reserva a conta ou carteira já incluída.
- Previsão de uso da reserva é uma estimativa condicionada aos dados cadastrados, não uma garantia.

## Sequência

1. Mapear todos os consumidores de movimentações, inclusive fechamento, relatórios, importação, exportação, arquivamento, sincronização, backup, projeções, filtros e captura rápida. Definir representação compatível com registros existentes.
2. Implementar operações vinculadas, edição, exclusão e reversão; tratar datas futuras, valores em centavos, transferências e rendimentos. Validar impacto nas contas e na meta.
3. Criar revisão de histórico e conciliação de importação com confirmação, preservando vínculos e evitando duplicatas.
4. Atualizar resumos, relatórios, fluxo de caixa, fechamento e projeções. Adicionar meta mensal de aporte, com cálculo pela data e pelas operações confirmadas.
5. Adicionar evolução patrimonial por período apenas para posições com cobertura e associação conhecidas; explicitar valores não vinculados ou desconhecidos.
6. Verificar cálculos e interface com contas vinculadas e não vinculadas, aportes, resgates, rendimentos, operações futuras, alterações, exclusão, importação repetida, arquivamento e sincronização offline. Atualizar documentação e versão da PWA.

## Critérios de aceite

- Receita de R$ 5.000, despesa de R$ 3.000 e aporte de R$ 1.000: despesas de R$ 3.000, aporte de R$ 1.000 e saldo de caixa reduzido em R$ 4.000, sem redução patrimonial pelo aporte.
- Resgate aumenta o saldo da conta e reduz a posição, sem alterar receita; rendimento é identificado separadamente.
- Repetir uma importação e associar uma movimentação existente não duplica operação nem posição.
- Registros históricos só mudam após confirmação; restauração, sincronização e arquivamento preservam suas relações.
