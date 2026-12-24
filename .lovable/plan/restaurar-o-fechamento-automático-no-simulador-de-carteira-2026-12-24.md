# Restaurar o fechamento automático no Simulador de Carteira

## Diagnóstico confirmado

A tentativa registrada às 02:35:17 UTC foi de **1.000 ações TAEE4, em 23/12/2025, com o preço em branco**. A consulta falhou com a mensagem para importar o pregão ou informar o preço manualmente.

Não há preços de TAEE4 de dezembro de 2025 nos dados B3 armazenados, nem registro de importação desse período. No modo de fontes públicas, o simulador consulta apenas o fechamento já armazenado e interrompe o registro se ele não existir. Não chama a importação automática. Por isso a compra não foi registrada e a simulação não recebeu esse aporte para calcular.

## Correção proposta

1. Quando o preço estiver em branco, procurar primeiro o fechamento do ticker e da data exata nos dados B3 já armazenados.
2. Se faltar, consultar e importar automaticamente o arquivo oficial diário da data solicitada. Se esse arquivo não estiver disponível, tentar o arquivo mensal correspondente, aproveitando a importação existente e seus limites de tempo e tamanho.
3. Consultar novamente o ticker e a data exata depois da importação. Registrar a compra apenas com um fechamento válido, sem usar o preço de outro dia ou de outra classe do ativo.
4. Manter o preço preenchido manualmente como prioridade, sem fazer consultas históricas desnecessárias. Preservar a BRAPI adormecida no modo público.
5. Diferenciar as mensagens para importação em andamento, indisponibilidade da fonte e ausência do ativo/data em um arquivo consultado com sucesso. Não interpretar falha da fonte como prova de que não houve pregão. Preservar os campos preenchidos para uma nova tentativa.
6. Exibir o fechamento utilizado e sua data ao concluir, atualizar a simulação e manter os cálculos financeiros existentes.

## Detalhes técnicos

- Centralizar a resolução do fechamento oficial em um helper server-side reutilizável, chamado por `addSimLot` após a autenticação.
- Reutilizar `importOfficial` com consultas limitadas a um dia e, quando necessário, um mês; verificar status e erros reais de importação, sem tratar uma importação em andamento ou falha anterior como sucesso.
- Tratar explicitamente erros da leitura de `b3_daily_quotes` e validar preço positivo, finito, ticker e data.
- Inspecionar outros consumidores do fechamento exato e compartilhar a resolução onde aplicável, sem expandir a correção para importações históricas amplas ou modificar cálculos.
- Nenhuma nova tabela é prevista.

## Validação

- Testes para preço manual prioritário, fechamento já armazenado, importação automática quando ausente, alternativa mensal, erro da fonte, importação em andamento e rejeição de outra data/classe.
- Reproduzir TAEE4 em 23/12/2025 no navegador com uma simulação de teste separada, verificar o fechamento oficial utilizado e o resultado calculado, sem alterar a carteira A1 do usuário. Remover apenas os registros criados pelo teste.
- Conferir que um dia sem cotação confirmada não gera compra com preço inventado e que a BRAPI não foi chamada no modo público.
- Conferir os testes e a verificação de compilação após a correção.
