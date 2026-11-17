# Comportamento do painel FiscalGuard

O escopo funcional vem de [FISCALGUARD_INSTRUCTIONS.md](FISCALGUARD_INSTRUCTIONS.md). Os serviços de [análise e consulta](src/FiscalGuard.Api/AnalysisEndpoints.cs) determinam os limites de upload, os estados dos resultados e o alcance do histórico. A aplicação apresenta dados em pt-BR, com horário de São Paulo.

## Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Select/Listbox | Filtros nativos em History e Reports | Contratos de filtros da API | Popup do navegador para listas curtas | Lint e checagem de tipos |
| Form | Upload e SearchField | Limite do endpoint e parâmetros de busca | Validação textual no upload e busca segura para composição | Testes de contrato, lint e checagem de tipos |
| Scrollbar | globals.css | DESIGN.md | Rolagem horizontal nas regiões de tabela | Teste de tokens e auditoria estática |
| CRUD | API de análise e fluxo Upload → AnalysisDetails | POST e GET de análises | Detalhe da análise recém-criada e leitura a partir do histórico | Testes de integração em processo |

## Fluxos

- O envio aceita um arquivo e informa formato e tamanho antes da seleção. O botão de seleção atende teclado e o envio pode ser cancelado. Em caso de resposta incerta, o usuário mantém o arquivo selecionado e recebe acesso ao histórico para conferir o resultado antes de reenviar.
- Após HTTP 201, o formulário abre o detalhe retornado. O detalhe distingue achados próprios da validação XSD pela RTC e mostra a evidência em valores decimais.
- O histórico guarda busca, status, ordenação e página na URL. A busca espera 300 ms para digitação, aplica limpeza e Enter imediatamente e cancela requisições superadas. A API devolve a última página válida quando uma URL antiga excede os resultados atuais.
- O painel e os relatórios compartilham os indicadores agregados. Períodos filtrados usam a janela retornada pela API e CSV exporta somente o resumo exibido. A falta de um indicador recebe um rótulo de indisponibilidade.
