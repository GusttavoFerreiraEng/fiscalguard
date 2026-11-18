#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projetos"
RTC_DIR="$ROOT/calculadora-rtc-regime-regular"
URL="https://github.com/ReceitaFederal/calculadora-rtc-regime-regular.git"

for cmd in java git; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Falta o comando $cmd no WSL. Instale-o antes de continuar." >&2
    exit 1
  fi
done

echo 'Versão do Java:'
java -version

java_major=$(java -XshowSettings:properties -version 2>&1 |
  awk '$1 == "java.specification.version" {print $3}')
if [[ ! "$java_major" =~ ^[0-9]+$ ]] || (( java_major < 21 )); then
  echo 'A Calculadora RTC exige Java 21 ou superior.' >&2
  exit 1
fi

mkdir -p "$ROOT"
if [[ ! -d "$RTC_DIR" ]]; then
  git clone "$URL" "$RTC_DIR"
elif [[ ! -f "$RTC_DIR/mvnw" ]]; then
  echo "A pasta $RTC_DIR já existe, mas não parece conter o projeto RTC. Não vou sobrescrevê-la." >&2
  exit 1
else
  echo "Reutilizando instalação RTC em $RTC_DIR"
fi

cd "$RTC_DIR"
mkdir -p ./calculadora/db
if [[ ! -s ./calculadora/db/calculadora-pro.db ]]; then
  echo 'Gerando banco SQLite oficial com Flyway...'
  bash ./mvnw flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf --batch-mode --errors
fi

if [[ ! -s ./calculadora/db/calculadora-pro.db ]]; then
  echo 'Banco SQLite não foi criado. Consulte as mensagens do Flyway.' >&2
  exit 1
fi

echo 'Banco SQLite encontrado:'
ls -lh ./calculadora/db/calculadora-pro.db

echo 'Iniciando Calculadora RTC em http://127.0.0.1:8080/api ...'
exec bash ./mvnw spring-boot:run -Dspring-boot.run.profiles=offline \
  '-Dspring-boot.run.arguments=--server.address=127.0.0.1 --logging.level.br.gov.serpro.rtc.domain.service.xml.XmlService=OFF'
