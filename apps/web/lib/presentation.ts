import type { RtcValidation, Status } from "./api";

const date = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo",
});
export const formatDate = (value: string) => date.format(new Date(value));
const number = new Intl.NumberFormat("pt-BR");
export const formatNumber = (value: number) => number.format(value);
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function formatMoney(value: string) {
  const [whole, fraction = "00"] = value.split(".");
  return money.formatToParts(BigInt(whole))
    .map(part => part.type === "fraction" ? fraction.padEnd(2, "0") : part.value).join("");
}

export const statusLabels: Record<Status, string> = {
  review: "Necessita revisão",
  clear: "Sem inconsistências",
};

export const rtcLabels: Record<RtcValidation, string> = {
  Disabled: "Desativada",
  NotApplicable: "Não aplicável ao leiaute enviado",
  Valid: "Aprovada no XSD",
  Invalid: "Rejeitada no XSD",
  Unavailable: "Serviço indisponível",
};
