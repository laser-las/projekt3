export type Cur = "SEK" | "USD" | "EUR" | "GBP";
export const CURRENCIES: Cur[] = ["SEK", "USD", "EUR", "GBP"];

// Ungefärliga fasta växelkurser (SEK -> valuta). Används bara för visning.
export const RATES: Record<Cur, number> = { SEK: 1, USD: 0.093, EUR: 0.086, GBP: 0.073 };
const SYMBOL: Record<Cur, string> = { SEK: "kr", USD: "$", EUR: "€", GBP: "£" };

const nf = (min: number, max: number) =>
  new Intl.NumberFormat("sv-SE", { minimumFractionDigits: min, maximumFractionDigits: max });

export function money(sek: number, cur: Cur = "SEK", decimals?: number) {
  const v = sek * RATES[cur];
  const d = decimals ?? (Math.abs(v) >= 1000 ? 0 : 2);
  const n = nf(d, d).format(v);
  return cur === "SEK" ? `${n} kr` : `${SYMBOL[cur]}${n}`;
}

export function signedMoney(sek: number, cur: Cur = "SEK") {
  return `${sek > 0 ? "+" : sek < 0 ? "−" : ""}${money(Math.abs(sek), cur, 0)}`;
}

export function price(sek: number, cur: Cur = "SEK") {
  const v = sek * RATES[cur];
  const d = Math.abs(v) >= 10000 ? 0 : 2;
  return nf(d, d).format(v);
}

export function pct(v: number) {
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${nf(1, 1).format(Math.abs(v))} %`;
}

export function qty(v: number) {
  return nf(0, 6).format(v);
}

export function dateTime(iso: string) {
  const d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : iso + "Z");
  return d
    .toLocaleString("sv-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    .replace(".", "");
}

export const tone = (v: number) => (v > 0 ? "text-up" : v < 0 ? "text-down" : "text-ink");
