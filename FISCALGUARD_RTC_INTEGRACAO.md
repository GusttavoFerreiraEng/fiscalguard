FiscalGuard — integração real com a Calculadora RTC da Receita Federal
Objetivo
Integrar agora a instância local oficial da ReceitaFederal/calculadora-rtc-regime-regular (Java 21+, Spring Boot, SQLite) ao FiscalGuard já existente em C# / ASP.NET Core. Preserve a análise própria do FiscalGuard, sua API HTTP, seus testes e o frontend minimalista. A integração deve ser demonstrada com respostas reais da RTC; testes com HttpClient simulado são complementares, não substituem o teste real.
Referências oficiais verificadas
- Código e README: https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
- Exemplos e formatos: https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/blob/main/docs/exemplos.md
- Swagger local após inicializar: http://localhost:8080/api/swagger-ui.html
- Validação oficial: POST http://localhost:8080/api/calculadora/xml/validate?tipo=nfe&subtipo=nota
- O endpoint usa Content-Type: application/xml; para validação bem-sucedida retorna true, e quando a validação XSD falha responde HTTP 422 com linha/coluna. subtipo=grupo é diferente de subtipo=nota.
Regras de trabalho para o Codex CLI
1. Inspecione o projeto existente e seu README antes de alterar arquivos, especialmente src/FiscalGuard.Api/AnalysisEndpoints.cs, as classes do cliente RTC e os testes. Nunca recrie a solução.
2. Use as skills instaladas de ASP.NET Core, C# e testes quando disponíveis. Não presuma que estejam instaladas.
3. Não use Docker nem PostgreSQL nesta etapa. Não altere o design do frontend. Não faça git push, deploy ou mudança destrutiva.
4. Não copie/adicione o repositório oficial dentro do repositório FiscalGuard. Use a pasta irmã ~/projetos/calculadora-rtc-regime-regular para não versionar acidentalmente a aplicação Java e o banco SQLite.
5. Não envie XML fiscal real, dados sensíveis, segredos ou XML integral para logs. Para testes, use XML sintético.
6. Se a execução do Java/Maven for bloqueada pelo sandbox do agente, não alegue integração real concluída: forneça os comandos para executar no terminal WSL do usuário e o diagnóstico do bloqueio.
Fase A — executar a Calculadora RTC oficial localmente
No Ubuntu/WSL, após verificar java -version (Java 21 ou superior) e git --version:
mkdir -p ~/projetos
cd ~/projetos
git clone https://github.com/ReceitaFederal/calculadora-rtc-regime-regular.git
cd calculadora-rtc-regime-regular
mkdir -p ./calculadora/db
./mvnw flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf --batch-mode --errors
ls -lh ./calculadora/db/calculadora-pro.db
./mvnw spring-boot:run -Dspring-boot.run.profiles=offline
Atenção: se a pasta já existir, não reclone nem apague; apenas inspecione e siga os passos necessários. O Maven Wrapper pode precisar baixar dependências pela internet na primeira execução. Se o wrapper não estiver executável, verifique permissões antes de tentar chmod +x ./mvnw. Mantenha a aplicação Java em execução em um terminal próprio.

Confirme que a UI OpenAPI está acessível: http://localhost:8080/api/swagger-ui.html. Verifique a porta se 8080 estiver ocupada. Não confunda retornar HTTP 422 (XML inválido) com falha de conectividade.
Fase B — ativar o cliente RTC já desenvolvido em C#
No outro terminal (a partir da raiz do FiscalGuard):
cd ~/projetos/fiscalguard
export Rtc__BaseUrl="http://127.0.0.1:8080"
export Rtc__TimeoutSeconds="10"
dotnet run --project src/FiscalGuard.Api --launch-profile http
Importante: essas variáveis precisam estar no mesmo processo/shell que inicia a API C#. O frontend não precisa do URL da RTC; deve continuar chamando somente a API C# na porta configurada no README.

Inspecione a implementação para confirmar que Rtc__BaseUrl realmente habilita a integração, que o URL é só loopback em desenvolvimento, e que o cliente usa a rota oficial correta e Content-Type: application/xml. Não substitua o endpoint da RTC por uma rota imaginária. Corrija somente o que for necessário.
Fase C — validar o funcionamento real
1. Confirme saúde da API C#: curl -i http://localhost:5245/health (ou porta efetiva do perfil).
2. Confirme que a RTC responde no Swagger e teste seu endpoint oficial com documento sintético. Um XML de NF-e mínimo do FiscalGuard pode falhar corretamente no XSD por não ser uma nota completa.
3. Envie ao FiscalGuard um XML sintético com raiz NFe e confira a resposta de /api/v1/analyses.
4. Verifique que a análise própria (FG-NFE-001) permanece independente e que a resposta da Receita aparece separadamente em rtcValidation.
5. Teste casos de retorno válido e inválido da RTC, timeout e RTC desligada; a indisponibilidade deve ser visível e não transformada em validado nem em achado de fraude.
6. Confirme o comportamento documentado: o wrapper nfeProc é analisado localmente e não é enviado à RTC se o cliente atual limitar a integração à raiz NFe. Não amplie o escopo silenciosamente.
7. Não transforme um 422 de XSD em erro HTTP genérico do FiscalGuard; represente a falha estrutural de forma compreensível, separada das inconsistências próprias.
8. Quando houver possibilidade, produza um exemplo XSD-válido usando os esquemas oficiais e dados sintéticos, distinto do XML mínimo usado apenas para a regra local. Não declare que houve teste de sucesso XSD se não tiver comprovado.
Fase D — testes, README e entrega
- Execute dotnet build FiscalGuard.slnx e os testes disponíveis.
- Preserve os testes com HTTP simulado e adicione testes para resposta RTC real conforme os contratos, quando possível.
- Documente as portas, as variáveis Rtc__BaseUrl/`Rtc__TimeoutSeconds`, como gerar o SQLite e iniciar a RTC, limites do modelo 55 e a diferença entre validação XSD e cálculos tributários.
- Não declare cálculo real de CBS/IBS/IS implementado nesta etapa. A validação XSD é uma integração, o cálculo tributário exige outro contrato (POST /api/calculadora/observabilidade/regime-geral) e dados de entrada apropriados.
- Ao final, apresente: arquivos modificados, comandos rodados, respostas de status observadas, testes que passaram, testes não executados e limitações.
Critérios de aceite
- Receita Federal real no localhost:8080 com SQLite gerado e perfil offline.
- FiscalGuard real em C# com Rtc__BaseUrl habilitado.
- POST /api/v1/analyses continua funcionando e acrescenta resultado RTC apenas onde aplicável.
- Ausência de alteração desnecessária do frontend e das regras FG-NFE-001.
- Testes e documentação atualizados, sem afirmar validação ou cálculos não verificados.
Inicie agora pela inspeção do código existente, confirme as configurações do cliente RTC e execute os passos com verificações reais.