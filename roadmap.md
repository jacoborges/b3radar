# Tela inicial no smartphone
- [x] Carrossel fixo nas nove páginas móveis, com função atual centralizada e troca direta ao soltar; gráfico aberto permitiu navegar para Proventos sem voltar, e computador manteve navegação anterior. Dez testes passaram.
- [x] Nomes do carrossel brancos e arrasto imediato; seis testes passaram, primeiro movimento deslocou o carrossel e toque único abriu Índices na tela autenticada de 384 × 681. Build OK.
- [x] Criar carrossel circular dos menus principais, com pressão para arrastar, parada no item central e toque curto para abrir.
- [x] Fixar Expandir e Recolher ao lado da busca no cabeçalho da tela inicial.
- [x] Oito testes passaram; toque real abriu Busca e Índices, arrastos não abriram funções, cinco setores expandiram/recolheram e o menu desktop foi preservado. Build OK.

# Gráficos no smartphone
- [x] Corrigir cortes dos controles e ficha, manter um gráfico ao girar celulares e compactar TradingView em todas as telas; 11 testes passaram. Carteira, Proventos, Simulador, Ranking, Busca Avançada, Índices, Grupos e histórico conferidos autenticados; CMA e TradingView renderizaram. Evolução passou a caber na largura sem exigir arrasto lateral.
- [x] Ajustar dimensões e controles dos gráficos individuais, grade e ficha à tela útil; nove testes passaram, carteira autenticada conferida em 320×568, 390×844, 740×360 e desktop, com troca de ativo/fontes e gráfico da ficha sem corte lateral. CMA manteve carregamento externo pendente; TradingView renderizou.
- [x] Detectar telas de celular e exibir um gráfico por vez na janela da carteira, preservando dois por página em telas maiores.
- [x] Adicionar navegação para o ativo anterior e o próximo ativo da carteira no cabeçalho dos gráficos móveis.
- [x] Nove testes passaram; carteira autenticada confirmou BRSR6/TAEE4 na grade e oito ativos no gráfico individual, avançar/voltar, TradingView, celular e desktop sem erros. Build OK.

# Organização dos ativos
- [x] Destacar posição em amarelo com fonte herdada do ticker e mudança de brilho a cada 2 segundos; Balanceamento sobre gráficos individuais, grade e ficha, cálculo com compra de 100 ações e retorno ao gráfico preservado verificados na conta, além de celular e redução de movimento. 14 testes passaram. Build OK.
- [x] Exibir quantidade e preço médio nos títulos de todos os gráficos de ações em carteira; 13 testes passaram, Carteira, grade, Proventos, ficha do ativo e título no celular verificados em sessão autenticada. Build OK.
- [x] Compartilhar as seis opções de organização nas cotações, Inteligência de Proventos, Carteira e Simulador, preservando posições ativas primeiro.
- [x] Testar os critérios e verificar a seleção nas telas autenticadas.

# Carteira: vendas e histórico
- [x] Mostrar retorno por venda com custo médio e proventos proporcionais recebidos durante a posse; 41 testes passaram, incluindo vendas parciais, reabertura, desdobramento e exclusão de pagamentos posteriores.
- [x] Adicionar gráfico evolutivo mensal/acumulado por ano e ativo, separando compras brutas, lucro/prejuízo nas vendas e proventos pagos; barras/linhas, retornos reais, filtro BBSE3 e celular verificados na carteira autenticada, sem erros. Build OK.
- [x] Adicionar aumentar/reduzir fonte no cabeçalho da movimentação e salvar por conta neste navegador; 14 testes passaram, tamanho real e restauração após recarregar verificados na carteira autenticada, celular no tamanho máximo sem ultrapassar margens e controles fixos acessíveis. Build OK.
- [x] Abrir movimentação em pop-up com detalhes mensais e saldo de vendas menos aportes mais proventos recebidos, em reais e percentual; 30 testes passaram e carteira autenticada verificada em desktop/celular, incluindo mês individual, últimos meses e fechamento por Esc. Build OK.
- [x] Movimentação da carteira totaliza aportes e vendas por mês/ano na linha; título abre lista completa agrupada e círculos abrem o mês escolhido. 10 testes passaram; carteira autenticada confirmou 5 meses, 15 operações em ordem cronológica e telas grande/pequena. Build OK.
- [x] Acrescentar linha de aportes mensais abaixo dos resultados; 11 testes passaram e carteira autenticada confirmou valores, detalhes de compras e troca de ano em duas larguras de janela.
- [x] Adicionar régua mensal de vendas, limite configurável na conta, alertas e estimativa fiscal; 29 testes passaram e fluxo autenticado validou persistência, vendas existentes e alerta, com limite restaurado a R$ 20 mil.
- [x] Garantir resultados e proventos de posições encerradas na linha do tempo e verificar com testes e Carteira autenticada.
- [x] Registrar vendas com validação de saldo e apurar resultado realizado.
- [x] Preservar compras, vendas e eventos oficiais do período, incluindo posições encerradas.
- [x] Ajustar proventos por posição na Data Com e esmaecer ativos encerrados.
- [x] Testar cálculos e validar o fluxo autenticado de compra, venda e histórico.

# Simulador: fechamento automático
- [x] Reler os proventos completos já salvos ao abrir/atualizar o simulador; separar recebidos, a receber e sem data. 31 testes passaram; teste autenticado com 100 TAEE4 desde 15/12/2025 confirmou R$ 68,94 recebidos e R$ 35,20 a receber, atualização manual e A1 sem direitos anteriores à compra. Simulação de teste removida.
- [x] Restaurar busca automática B3 por data exata com alternativa mensal; 29 testes passaram, TAEE4 em 23/12/2025 importou R$ 13,62 e calculou R$ 13.620,00 por 1.000 ações no navegador. Domingo sem cotação foi rejeitado; simulação de teste removida e A1 preservada.
- [x] Buscar fechamento histórico para compras sem preço manual e exibir falhas sem gravar preço incorreto.
- [x] Testar prioridade manual e fechamento por data; validar compra autenticada.

# Atualização manual de cotações
- [x] Adicionar Atualizar na tela principal e buscar carteiras antes dos ativos filtrados, sem o limite total do polling.
- [x] Propagar preços pelo cache compartilhado e testar prioridade e cobertura dos lotes.
- [x] Validar o botão na tela principal autenticada e navegação para a Carteira.
- [x] Confirmar fechamentos e sincronização real pelo cache compartilhado B3; BRAPI preservada e adormecida no modo público.
# Dados macro e novas fontes
- [x] Corrigir importação travada, preencher indicadores oficiais e validar atualização e histórico na página autenticada (24 séries preenchidas; risco-país disponível na fonte até julho/2024).
- [x] Catálogo e histórico macro (Banco Central SGS, Focus, Ipeadata) no banco e página Dados Macroeconômicos.
- [x] Selic, risco-país e Focus alimentando FCD e DDM/Gordon.
- [x] Confirmar importação das séries SGS com dados salvos e gráficos na página autenticada.
- [x] COTAHIST integrado com histórico anual em lotes mensais e fechamento diário; Fundamentus preservado como complemento dos fundamentos CVM.
- [ ] Atualização diária agendada (hoje atualiza ao abrir a página quando os dados têm mais de 12h).
# Grupos na Inteligência de proventos
- [x] Marcador de grupos à esquerda do ticker em cada linha da Inteligência de proventos, com popover para associar/criar grupos e persistência na conta.

# Cabeçalho compartilhado das listas
- [x] Fixar Ticker e Preço na lista principal com rolagem lateral sincronizada; verificado em celular vertical/horizontal, tablet e desktop, incluindo última coluna, novos setores e arrasto.
- [x] Fixar o cabeçalho da lista principal durante a rolagem.
- [x] Adicionar seleção de todos os indicadores fundamentalistas sem repetições e compartilhar a configuração nas demais listas de ativos.
- [x] Testar seleção, persistência, cabeçalho fixo e navegação entre listas (Carteira e Simulador preenchidos, seleção preservada após recarregar, celular sem ultrapassar margens).
- [x] Exportar carteira em PDF

# Busca Avançada
- [x] Criar página inicialmente vazia, filtros removíveis de indicadores/preço, grupos/setores e combinação de regras.
- [x] Buscar históricos reais em lotes, calcular variações por período e sequências de pregões, sem usar preços simulados.
- [x] Ranquear resultados; 17 testes passaram e busca autenticada confirmou 693 resultados por P/L e quedas reais em 2 de 4 seguradoras, sem erros, em desktop/tablet/celular.

# Leitura da análise de mercado
- [x] Fonte ajustável e leitura por voz com velocidade, pausa e parada; 2 testes passaram e janela TAEE4 autenticada verificada em desktop/celular. Ciclo de voz validado com instrumentação; áudio real não pôde ser ouvido porque o navegador de teste não possui vozes instaladas, e a mensagem de indisponibilidade foi confirmada.

# Percepção internacional nos Índices de Mercado
- [x] Preservar os índices e acrescentar ETFs, ADRs, câmbio, volatilidade global e Ibovespa em dólar.
- [x] Mostrar termômetro transparente, risco-país datado e fontes dos indicadores sem cotação confirmada; EMBI de 30/07/2024 identificado como histórico, fora do score.
- [x] Quatro testes passaram; página autenticada, atualização e detalhes verificados em desktop e celular, sem erros e sem ultrapassar margens. Build OK.
- [ ] Integrar CDS 5 anos, S&P Brazil BMI/40, Dow Jones Brazil Titans 20 ADR, DDI, curva DI, volatilidade implícita do real e ratings atuais: dependem de fontes externas confirmadas, algumas licenciadas; exibidos como indisponíveis com links de consulta, sem valores inventados.

# Fontes públicas CVM/B3
- [x] Coleta limitada e armazenamento de preços B3 e contas DFP/ITR com versões preservadas.
- [x] Preços oficiais compartilhados; consultas BRAPI adormecidas; fundamentos CVM nas listas e ficha, insumos no valuation sem estimar capital ausente.
- [x] Importação anual B3 em lotes mensais com interrupção/retomada; cobertura, datas e demonstrações completas na ficha e em Ajustes.
- [x] Importações reais: 251 pregões de 2024, DFP 2024 e 945 contas ITR 2025. Interface conectada conferida em desktop/celular; testes de regras passaram.
