# FiscalGuard

Analisa um subconjunto de campos da NF-e 4.00, modelo 55, e apresenta achados com evidência. O painel permite enviar XML, consultar análises recentes, filtrar o histórico e exportar indicadores agregados.

## Executar localmente

A aplicação usa o SDK .NET 10, Node.js 24 e npm. Execute a API a partir da raiz do projeto.

```bash
dotnet restore FiscalGuard.slnx
dotnet run --project src/FiscalGuard.Api --launch-profile http
```

Inicie o frontend em outro terminal.

```bash
cd apps/web
npm ci
npm run dev
```

Abra o painel em `http://127.0.0.1:3000`. A API local usa `http://localhost:5245`. O frontend encaminha `/api/v1/*` à origem configurada em `FISCALGUARD_API_URL`, cujo padrão é `http://127.0.0.1:5245`. Configure essa variável antes do build ou da execução em desenvolvimento.

Para testar o fluxo com um arquivo sintético, selecione [nfe-minimal.xml](tests/FiscalGuard.IntegrationTests/fixtures/nfe-minimal.xml) no painel ou envie o XML diretamente à API.

```bash
curl -i http://localhost:5245/api/v1/analyses \
  -H 'Content-Type: application/xml' \
  --data-binary @tests/FiscalGuard.IntegrationTests/fixtures/nfe-minimal.xml
```

O fixture contém apenas os campos da regra local. Uma validação XSD completa exige um documento com a estrutura oficial.

## API

| Método | Caminho | Resultado |
| --- | --- | --- |
| GET | `/health` | Saúde da API |
| POST | `/api/v1/analyses` | Recebe um corpo XML e retorna a análise criada, HTTP 201 |
| GET | `/api/v1/analyses` | Lista paginada com `search`, `status=clear\|review`, `sort=asc\|desc`, `page` e `pageSize` |
| GET | `/api/v1/analyses/upload-limits` | Tamanho máximo aceito em bytes |
| GET | `/api/v1/analyses/{id}` | Análise e seus achados |
| GET | `/api/v1/analyses/{id}/findings` | Achados da regra local |
| GET | `/api/v1/dashboard/summary` | Indicadores agregados com filtro opcional por `days` |

O OpenAPI fica em `/openapi/v1.json` no ambiente Development. Consultas são servidas com `Cache-Control: no-store`. O upload aceita `application/xml` ou `text/xml`. Configure o limite com `Analysis__MaxXmlBytes` (padrão de 2 MiB, entre 1 byte e 10 MiB).

A regra `FG-NFE-001` compara o total declarado de produtos à soma de `vProd` dos itens com `indTot=1`. A evidência preserva os decimais como strings no JSON. O status `clear` corresponde à ausência de achados da regra executada. Divergências pedem revisão. A análise local cobre as raízes `NFe` e `nfeProc` no namespace oficial. O parser bloqueia DTD e resolução externa, aplica limites de tamanho, profundidade e nós e rejeita campos obrigatórios ambíguos. [Leiaute da NF-e](https://www.nfe.fazenda.gov.br/Portal/exibirArquivo.aspx?AspxAutoDetectCookieSupport=1&conteudo=tQNDQOeNeyI%3D)

A API guarda em memória até 500 resultados concluídos por processo. Ela mantém o identificador gerado, horário, resultados e valores usados nas evidências. Requisições inválidas retornam ProblemDetails e ficam fora do histórico. Os registros expiram com a reinicialização ou pela capacidade. Use esta versão em ambiente local, com arquivos sintéticos para testes.

## Validação XSD opcional pela Calculadora RTC

A integração começa desativada. Com a Calculadora RTC de regime regular disponível localmente, defina `Rtc__BaseUrl=http://127.0.0.1:8080` antes de iniciar a API. Essa opção envia o XML original de documentos com raiz `NFe` ao processo local da Receita para validação XSD. A configuração aceita apenas uma origem loopback e o cliente tem timeout configurável por `Rtc__TimeoutSeconds` (padrão de 5 segundos).

O cliente usa `POST /api/calculadora/xml/validate?tipo=nfe&subtipo=nota`. A API registra o resultado desse serviço em `rtcValidation`, separado do status da análise local. O envelope `nfeProc` é avaliado apenas pela regra local. Os testes simulam o contrato HTTP documentado. A execução com o serviço oficial fica pendente. [README da Receita Federal](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular), [exemplos e contrato de validação](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/blob/main/docs/exemplos.md)

## Verificação

```bash
dotnet build FiscalGuard.slnx
dotnet run --project tests/FiscalGuard.IntegrationTests --no-build
cd apps/web
npm run lint
npm run typecheck
npm test
npm run build
```

A suíte de integração executa o pipeline ASP.NET Core em processo, cobre o parser, os endpoints e o histórico e simula o transporte RTC. A sessão tinha os pacotes originais da API em cache. O restore offline usou `--source ~/.nuget/packages -p:NuGetAudit=false`.

PostgreSQL com migrações EF Core, suíte xUnit, teste com a RTC oficial, validação com o pacote XSD local, análise tributária e estimativa de risco estão pendentes. O cálculo de tributos depende dos campos exigidos no contrato da Receita. Simples Nacional e geração de DANFSe ficam para etapas posteriores. [Esquemas publicados no Portal NF-e](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=BMPFMBoln3w%3D), [Calculadora RTC Simples Nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional), [Gerador DANFSe](https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse)
# fiscalguard
