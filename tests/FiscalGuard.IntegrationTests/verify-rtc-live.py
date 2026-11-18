"""Verifica os processos locais da Receita Federal e do FiscalGuard por HTTP real."""
import argparse
import http.client
import json
from pathlib import Path
import re
import sys

FIXTURES = Path(__file__).resolve().parent / "fixtures"
RTC_VALIDATE = "/api/calculadora/xml/validate?tipo=nfe&subtipo=nota"
ANALYSES = "/api/v1/analyses"


class VerificationError(Exception):
    pass


def check(condition, message):
    if not condition:
        raise VerificationError(message)


def request(port, path, xml=None):
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=20)
    try:
        if xml is None:
            connection.request("GET", path)
        else:
            connection.request("POST", path, body=xml, headers={"Content-Type": "application/xml"})
        response = connection.getresponse()
        data = response.read(4 * 1024 * 1024 + 1)
        check(len(data) <= 4 * 1024 * 1024, f"Resposta maior que o esperado na porta {port}.")
        return response.status, data, response.getheader("Location")
    finally:
        connection.close()


def require_status(label, response, expected):
    status, data, _ = response
    print(f"{label} HTTP {status}")
    check(status == expected, f"{label} deveria retornar HTTP {expected}.")
    return data


def analyze(label, xml, rtc_status, finding=False):
    data = require_status(label, request(5245, ANALYSES, xml), 201)
    result = json.loads(data)
    check(result.get("rtcValidation") == rtc_status,
          f"{label} deveria retornar rtcValidation={rtc_status}.")
    check(result.get("status") == ("review" if finding else "clear"), "Status da regra local inesperado.")
    findings = [entry["finding"]["code"] for entry in result["findings"]]
    check(findings == (["FG-NFE-001"] if finding else []), "Achados da regra local inesperados.")
    print(f"  rtcValidation={rtc_status} status={result['status']} achados={len(findings)}")


def verify_online(valid, minimal):
    swagger = request(8080, "/api/swagger-ui.html")
    if swagger[0] in (301, 302, 303, 307, 308):
        print(f"RTC Swagger HTTP {swagger[0]}")
        check(swagger[2] == "/api/swagger-ui/index.html", "Redirecionamento inesperado do Swagger.")
        swagger = request(8080, swagger[2])
    require_status("RTC Swagger UI", swagger, 200)
    api_docs = json.loads(require_status("RTC OpenAPI", request(8080, "/api/api-docs"), 200))
    check("/calculadora/xml/validate" in api_docs.get("paths", {}), "Rota de validação ausente no OpenAPI.")

    success = require_status("RTC nota sintética", request(8080, RTC_VALIDATE, valid), 200)
    check(json.loads(success) is True, "O corpo da validação bem-sucedida deve ser o booleano true.")

    rejected = require_status("RTC nota mínima", request(8080, RTC_VALIDATE, minimal), 422)
    location = re.search(r"linha (\d+), coluna (\d+)", json.loads(rejected).get("detail", ""))
    check(location is not None, "A resposta XSD 422 deve indicar linha e coluna.")
    print(f"  XSD rejeitou na linha {location[1]}, coluna {location[2]}")

    analyze("FiscalGuard nota sintética", valid, "Valid")
    analyze("FiscalGuard nota mínima", minimal, "Invalid")
    total = b"<vProd>10.00</vProd>"
    start = valid.index(b"<ICMSTot>")
    mismatch = valid[:start] + valid[start:].replace(total, b"<vProd>11.00</vProd>", 1)
    analyze("FiscalGuard nota com divergência local", mismatch, "Valid", finding=True)
    _, _, root = valid.partition(b'<NFe xmlns=')
    check(bool(root), "Raiz esperada ausente no fixture.")
    wrapped = (b'<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">'
               + b'<NFe xmlns=' + root + b'</nfeProc>')
    analyze("FiscalGuard nfeProc", wrapped, "NotApplicable")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtc-desligada", action="store_true", help="Confere o comportamento com a porta 8080 fechada.")
    arguments = parser.parse_args()
    valid = (FIXTURES / "nfe-rtc-synthetic.xml").read_bytes()
    minimal = (FIXTURES / "nfe-minimal.xml").read_bytes()

    if arguments.rtc_desligada:
        try:
            request(8080, "/api/swagger-ui.html")
        except ConnectionRefusedError:
            print("RTC na porta 8080 recusou a conexão.")
        else:
            raise VerificationError("A RTC ainda está respondendo na porta 8080.")

    require_status("FiscalGuard health", request(5245, "/health"), 200)
    if arguments.rtc_desligada:
        analyze("FiscalGuard com RTC desligada", valid, "Unavailable")
    else:
        verify_online(valid, minimal)
    print("Verificação HTTP concluída.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, http.client.HTTPException, ValueError, VerificationError) as error:
        # Mensagens de parsing podem conter trecho da resposta. Registre somente a classe.
        reason = str(error) if isinstance(error, (OSError, VerificationError)) else type(error).__name__
        sys.exit(f"Verificação HTTP falhou. {reason}")
