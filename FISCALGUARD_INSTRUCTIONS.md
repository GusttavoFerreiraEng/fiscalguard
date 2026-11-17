FiscalGuard — Instruções para o Codex
Documento de trabalho do agente. Leia integralmente antes de editar qualquer arquivo.
Projeto: FiscalGuard — análise de documentos fiscais, identificação de inconsistências e classificação explicável de risco.
Data de referência: 17/11/2026.

1. Papel, objetivo e prioridades
Você atuará como engenheiro de software sênior, com foco em C#/.NET 10, ASP.NET Core, arquitetura de software, segurança de XML fiscal, testes automatizados e Next.js/React.

Construa uma aplicação profissional, incremental e verificável. Ela deve receber documentos fiscais suportados, identificar inconsistências a partir de regras explícitas, integrar-se quando aplicável à Calculadora RTC da Receita Federal e apresentar resultados claros em um dashboard administrativo.

Prioridades, nesta ordem: segurança e correção, contratos reais, testes, manutenção do código existente, usabilidade e simplicidade visual.

Não afirme que um documento é fraudulento apenas com base em uma inconsistência ou pontuação heurística. Use termos como "inconsistência", "alerta", "risco estimado" e "necessita revisão".
2. Contexto do repositório e regras de execução
O usuário iniciou o projeto em ~/projetos/fiscalguard, no WSL Ubuntu, com:
- Solução .NET (FiscalGuard.sln ou .slnx, conforme o SDK).
- src/FiscalGuard.Api em ASP.NET Core, com endpoint GET /health.
- src/FiscalGuard.Domain e possivelmente Findings/FiscalFinding.cs, contendo FiscalFinding e FindingSeverity.
Esses itens são contexto informado, não uma garantia do estado atual. Inspecione-os antes de prosseguir.
1. Confirme a pasta raiz e examine a árvore de arquivos, projetos, dependências e Git (git status).
2. Preserve o código e as alterações existentes. Não recrie a solução ou sobrescreva arquivos sem necessidade.
3. Não altere outros repositórios. Não execute comandos destrutivos, sudo, deploys, pushes ou mudanças em serviços externos sem autorização.
4. Não use Docker inicialmente; prefira a execução local no WSL.
5. Não interrompa o trabalho só para fazer perguntas que possam ser resolvidas pela inspeção do código. Se algo fundamental estiver ausente, registre a limitação e implemente apenas o que puder validar.
6. Ao final de cada etapa, execute os testes pertinentes e relate claramente o que funcionou, falhou ou ficou pendente.
3. Descoberta e uso de skills/plugins
Antes de implementar uma etapa, descubra quais skills e plugins estão realmente disponíveis nesta sessão. Não pressuponha que estejam instalados só por serem citados aqui.
Nome desejado	Uso quando estiver disponível
frontend-design	Examinar as imagens de referência e construir a interface minimalista responsiva.
dotnet-aspnetcore	Endpoints ASP.NET Core, DI, tratamento de erros, configuração e HTTP.
dotnet	Padrões C#, organização e manutenção da solução .NET.
dotnet-test	Testes automatizados, xUnit, integração e confiabilidade.
dotnet-data	EF Core, PostgreSQL, migrações e persistência.
fiscal-security, caso criada	Segurança no processamento de XML e rastreabilidade fiscal.


Procedimento:
1. Examine as skills listadas pelo Codex e os arquivos SKILL.md acessíveis (globais ou do workspace, como .agents/skills/).
2. Se houver plugin .NET instalado, siga as orientações relevantes sem contrariar as regras deste documento.
3. Leia as instruções da skill antes de utilizá-la. Invoque $frontend-design quando o ambiente permitir e fizer sentido.
4. Se uma skill não estiver disponível, não bloqueie o desenvolvimento: trabalhe com boas práticas gerais e registre a ausência.
5. Não tente instalar marketplaces dentro do sandbox do agente, nem tente contornar restrições de ~/.codex/permissões. Se for necessária instalação, informe o comando ao usuário para executá-lo no terminal normal.
6. Skills auxiliam a implementação; não substituem testes, validação das APIs e os requisitos do projeto.
No relatório inicial, indique apenas quais skills foram realmente encontradas e como pretende empregá-las.
4. Tecnologias
Backend
- C# com .NET 10 / ASP.NET Core Web API.
- Arquitetura limpa e pragmática: Domain, Application, Infrastructure, Api.
- PostgreSQL e Entity Framework Core quando a etapa de persistência começar.
- IHttpClientFactory para integrações externas.
- Testes com xUnit e projetos específicos de testes.
- OpenAPI para documentação dos endpoints, quando apropriado.
- Sem componentes ou frameworks supérfluos.
Frontend
- Next.js (App Router) + React + TypeScript + Tailwind CSS.
- Componentes reutilizáveis, responsividade, HTML semântico e acessibilidade.
- React Server Components onde apropriado; Client Components quando precisarem de estado/interação.
- Sem biblioteca de animação pesada.
5. Integração fiscal — contratos reais em primeiro lugar
Repositórios oficiais de referência:
- Calculadora RTC — Regime Regular: https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
- Calculadora RTC — Simples Nacional: https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional
- Gerador DANFSe: https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse
O núcleo fiscal em Java e o gerador de DANFSe em Go são serviços/projetos distintos. O backend do FiscalGuard continua sendo C#. Não reescreva os serviços oficiais em C#.
1. Inspecione o README, código, contratos e instruções de execução atuais antes de integrar.
2. Identifique quais endpoints realmente existem e se são expostos localmente, publicamente ou apenas como funcionalidade da biblioteca.
3. Comece pela Calculadora RTC de regime regular quando houver contrato adequado. Integrações com Simples Nacional e geração de DANFSe são futuras/opcionais.
4. Crie um cliente HTTP tipado, DTOs e configuração de base URL; use timeout e tratamento explícito para falha/indisponibilidade.
5. Utilize fixtures e respostas simuladas claramente sinalizadas para testes de contrato e cenários offline.
6. Nunca invente endpoints, campos ou regras tributárias oficiais; quando não houver evidência, registre pendente de verificação.
7. Diferencie os resultados do motor da Receita Federal das regras próprias do FiscalGuard.
6. Estrutura-alvo (evoluir, não recriar)
fiscalguard/
├── src/
│   ├── FiscalGuard.Api/
│   ├── FiscalGuard.Application/
│   ├── FiscalGuard.Domain/
│   └── FiscalGuard.Infrastructure/
├── apps/
│   └── web/                     # Next.js, quando iniciar o frontend
├── tests/
│   ├── FiscalGuard.UnitTests/
│   └── FiscalGuard.IntegrationTests/
├── docs/
│   └── fiscalguard-ui-references/
│       ├── 01-dashboard.jpg
│       ├── 02-transactions-red.jpg
│       └── 03-data-table.jpg
├── FISCALGUARD_INSTRUCTIONS.md
└── README.md
Direção de dependências: Domain não referencia infraestrutura nem HTTP. Application depende de Domain e abstrações. Infrastructure implementa abstrações. Api configura DI e oferece endpoints. Evite abstrações vazias e complexidade prematura.
7. Backend — escopo funcional
Análise de XML fiscal
- Recebimento de arquivo XML com tamanho máximo configurável.
- Identificação de tipos de documento efetivamente suportados; não prometer suporte irrestrito a NF-e/NFS-e.
- Parser XML seguro com DTD desabilitado e resolução externa desativada; proteção contra XXE e consumo excessivo de recursos.
- Validação de esquema XSD quando houver um conjunto oficial confiável e correspondente ao documento.
- Extração tipada de campos relevantes sem transformar toda a lógica em strings genéricas.
- Execução de regras de inconsistência transparentes e testáveis.
- Integração com a Receita quando o contrato e a entrada permitirem.
- Resultado com status e evidências, mas sem apresentar suspeita como confirmação de fraude.
Achados e risco
Cada achado deve informar, quando aplicável: código interno, título/descrição, gravidade, regra utilizada, evidência, localização/campo no documento e data.

Uma eventual pontuação de 0–100 deve ser determinística, explicável e configurável, com pesos documentados; não fingir que é índice oficial da Receita. Comece com regras pequenas e testes unitários.
Persistência (etapa posterior)
Salvar identificador, horário, tipo, status, indicadores e achados da análise. Minimizar PII e dados fiscais sensíveis. Não armazenar XML integral sem decisão explícita e política de retenção; não registrar XML em logs.
Endpoints planejados do FiscalGuard
Estes são nossos endpoints, a implementar gradualmente:
GET    /health
POST   /api/v1/analyses
GET    /api/v1/analyses
GET    /api/v1/analyses/{id}
GET    /api/v1/analyses/{id}/findings
GET    /api/v1/dashboard/summary
Use validação de entradas, status HTTP adequados, paginação quando necessário e ProblemDetails nos erros. Não publicar endpoints não implementados como prontos.
8. Frontend — identidade visual obrigatória
Referências enviadas pelo usuário
Abra as três imagens reais no workspace em docs/fiscalguard-ui-references/. Elas são o ponto de partida da implementação:
1. 01-dashboard.jpg: referência para sidebar fina à esquerda, header discreto, cards enxutos, gráficos e distribuição do dashboard.
2. 02-transactions-red.jpg: referência para identidade branca/vermelha e organização visual das listagens. Não copiar a orientação direita-para-esquerda, textos em hebraico ou gradientes.
3. 03-data-table.jpg: referência principal para tabelas corporativas, toolbar com busca/filtros, cabeçalhos, badges, alinhamento, paginação e densidade de informações.
Combine os princípios das três em uma interface própria do FiscalGuard. Não copie logotipos, conteúdo financeiro ou identidade de marcas das referências. O conteúdo deve ser fiscal: XML, análises, inconsistências, riscos e relatórios.

Se algum arquivo de imagem estiver ausente, indique qual falta. Não finja que o visual foi inspecionado.
Estética
Minimalist Enterprise: predominância de branco, bastante legibilidade, bordas finas, alinhamento rigoroso, boa densidade informacional, vermelho como detalhe de identidade. Sem visual futurista.
Token	Hex
Fundo principal	#FFFFFF
Fundo alternativo	#F8F9FA
Vermelho principal	#C62828
Vermelho de hover	#B71C1C
Vermelho suave	#FDECEC
Texto principal	#171717
Texto secundário	#6B7280
Bordas	#E5E7EB


- Fonte: Inter ou equivalente de excelente legibilidade.
- Sidebar desktop por volta de 232 px, header 64 px, conteúdo com padding em torno de 24 px (ajustáveis pela responsividade).
- Cantos discretos e sombras mínimas ou inexistentes.
- Vermelho em seleção da navegação e ações primárias; cores semânticas distintas para erro, alerta, sucesso e informação.
- Ícones simples e coerentes; tabelas compactas, acessíveis e legíveis.
- Sem gradientes decorativos, glassmorphism, neumorphism, glow, partículas, parallax, 3D, animações de entrada, grandes cards vazios ou efeitos gratuitos.
- Hover/foco apenas para comunicar interatividade e acessibilidade, sem espetáculo visual.
Páginas
1. Dashboard: indicadores de total de análises, documentos com inconsistências, análises sem inconsistências detectadas e pendentes/erro; gráficos apenas se houver dados úteis; análises recentes.
2. Nova análise: upload XML por seleção ou drag-and-drop, validação de arquivo, envio e estados de processamento; nunca mostrar análise concluída sem resposta real.
3. Histórico: tabela nos moldes da 3ª referência com ID, tipo, data, status, achados, risco e ação; busca, filtros, ordenação, paginação e estados vazios/erro/loading.
4. Detalhe da análise: status, dados essenciais, risco estimado e tabela de achados com severidade, regra e evidência.
5. Relatórios: visualização agregada, filtros e exportação somente quando houver operação real implementada.
Componentes sugeridos: AppSidebar, AppHeader, PageHeader, MetricCard, DataTable, StatusBadge, RiskBadge, SearchInput, FilterSelect, Pagination, EmptyState, ErrorState, LoadingState, XmlUpload.
Qualidade e comportamento
- Datas e números formatados para pt-BR.
- Estados de loading, vazio, sucesso e falha claros.
- Filtros, busca e paginação devem funcionar, não ser decorativos.
- Sem botões inertes ou gráficos com números fictícios apresentados como reais.
- Mobile sem cortes/overflows; tabelas podem ter rolagem horizontal quando apropriado.
- Navegação por teclado, rótulos, foco visível, contraste e semântica.
- Centralize chamadas HTTP e crie tipos TypeScript conforme contratos reais da API C#.
- Quando o backend ainda não oferecer algo, apresente indisponibilidade/estado de demonstração identificado, sem inventar dados reais.
9. Plano incremental de execução
Fase 0 — Inventário e plano curto
- Confirme pwd, arquivos existentes, projetos e git status.
- Liste skills/plugins realmente disponíveis.
- Leia o SKILL.md de cada skill relevante para a fase.
- Localize as três referências visuais e, para a integração, verifique os contratos atuais dos repositórios oficiais.
- Explique brevemente o estado atual e o primeiro incremento a implementar.
Fase 1 — Base do backend
- Garanta compilação da solução existente.
- Evolua Domain/Application/Infrastructure conforme necessidades reais.
- Crie um caso de uso pequeno e testável para análise com fixture XML local, sem integração tributária inventada.
- Adicione testes xUnit de casos válidos, inválidos e maliciosos.
- Execute dotnet restore, dotnet build e dotnet test (conforme projetos disponíveis).
Fase 2 — Integração fiscal confiável
- Leia contratos reais da Calculadora RTC e prepare cliente tipado em C#.
- Faça testes unitários com HTTP simulado e teste local real apenas se o serviço oficial estiver acessível.
- Documente claramente o que é integração real e o que é teste/mocking.
Fase 3 — Persistência, quando a base estiver estável
- PostgreSQL + EF Core, migrações e testes de persistência.
- Histórico paginado, resultados e observabilidade mínima.
Fase 4 — Frontend, quando contratos essenciais estiverem definidos
- Leia $frontend-design se disponível e examine as três imagens.
- Implemente tokens, App Shell, sidebar/header, dashboard e tabela de histórico.
- Depois implemente nova análise, detalhe e relatórios conforme suporte real do backend.
- Execute lint, checagem TypeScript, build e testes disponíveis.
Fase 5 — Revisão e documentação
- Revise segurança de upload/XML, falhas HTTP, acessibilidade e responsividade.
- Atualize README com execução local do backend/frontend, configurações e testes.
- Diferencie o que está funcional, simulado, parcialmente implementado e pendente.
Não tente desenvolver todas as fases em um único bloco gigantesco. Entregue incrementos pequenos, validando um antes do próximo. Se a sessão comportar avançar, prossiga apenas após os testes passarem.
10. Entrega e relato obrigatório
Ao final de cada incremento, informe de forma objetiva:
1. Skills/plugins encontrados e efetivamente utilizados.
2. Arquivos criados/modificados.
3. Decisões e motivação técnica.
4. Comandos executados e resultados concretos dos testes/build.
5. Funcionalidades funcionais, simuladas e pendentes.
6. Próximo incremento recomendado.
Comece pela inspeção do repositório existente. Não mude a identidade visual nem recrie a API sem necessidade.