"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, type ApiPortfolio, type ApiTransaction } from "./api";
import { CATALOG, CRYPTO_IDS, type MarketAsset } from "./catalog";
import { makeSeries } from "./series";
import { useSession } from "./session";

type CryptoRes = Record<string, { sek: number; sek_24h_change: number }>;
type DailyBarsRes = { data?: { close?: number | string }[] };
type StockQuote = { price?: number | string; changePercent?: number | string };
type SwedishStock = { symbol: string; close: number };
export type PortfolioPoint = { at: number; total: number };

type DataCtx = {
  assets: MarketAsset[];
  marketLoading: boolean;
  marketError: string;
  reloadMarket: () => Promise<void>;
  portfolio: ApiPortfolio | null;
  transactions: ApiTransaction[];
  portfolioLoading: boolean;
  portfolioError: string;
  reloadPortfolio: () => Promise<void>;
  portfolioHistory: PortfolioPoint[];
  assetBySymbol: (symbol: string) => MarketAsset | undefined;
  stats: Stats;
};

export type Stats = {
  balance: number; invested: number; holdingsValue: number; total: number;
  startCapital: number; profit: number; returnPct: number; dailyProfit: number; dailyReturnPct: number;
  rows: { holding: ApiPortfolio["holdings"][number]; asset?: MarketAsset; price: number; value: number; dev: number }[];
  byType: { Aktie: number; Fond: number; Krypto: number };
  series: number[];
};

const Ctx = createContext<DataCtx | null>(null);
const HISTORY_MAX_AGE = 365 * 24 * 60 * 60 * 1000;

function compactPortfolioHistory(points: PortfolioPoint[], now: number) {
  const buckets = new Map<string, PortfolioPoint>();
  for (const point of points) {
    const age = now - point.at;
    if (age < 0 || age > HISTORY_MAX_AGE) continue;
    const interval = age < 24 * 60 * 60 * 1000 ? 5 * 60 * 1000
      : age < 30 * 24 * 60 * 60 * 1000 ? 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;
    buckets.set(`${interval}:${Math.floor(point.at / interval)}`, point);
  }
  return [...buckets.values()].sort((a, b) => a.at - b.at);
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, settings, extraAssets } = useSession();
  const [live, setLive] = useState<Record<string, { price: number; change: number }>>({});
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState("");
  const [portfolio, setPortfolio] = useState<ApiPortfolio | null>(null);
  const [transactions, setTransactions] = useState<ApiTransaction[]>([]);
  const [portfolioLoading, setPortfolioLoading] = useState(true);
  const [portfolioError, setPortfolioError] = useState("");
  const [portfolioHistory, setPortfolioHistory] = useState<PortfolioPoint[]>([]);
  const [historyReady, setHistoryReady] = useState(false);
  const historyRef = useRef<PortfolioPoint[]>([]);

  const loadMarket = useCallback(async () => {
      setMarketError("");
    try {
      const heldStockSymbols = [...new Set(["AAPL", ...(portfolio?.holdings ?? [])
        .map((holding) => holding.symbol)
        // Innehav kan ha lagts till i databasen utan att finnas i katalogen,
        // till exempel INVE-A och AZN. Alla icke-krypto-symboler slås därför
        // upp hos DataCedar; fonder utan kursmatch behåller senaste pris.
        .filter((symbol) => !Object.values(CRYPTO_IDS).includes(symbol))])];
      const [data, dailyQuotes, liveStockQuotes] = await Promise.all([
        api<CryptoRes>("/crypto/prices"),
        Promise.all(extraAssets.filter((asset) => asset.sid).map(async (asset) => {
          try {
            const bars = await api<DailyBarsRes>(`/datacedar/bars?sid=${encodeURIComponent(asset.sid!)}`);
            const latest = bars.data?.at(-1)?.close;
            const previous = bars.data?.at(-2)?.close;
            const price = Number(latest);
            const before = Number(previous);
            if (!Number.isFinite(price) || price <= 0) return null;
            return [asset.symbol, { price, change: Number.isFinite(before) && before > 0 ? ((price / before) - 1) * 100 : asset.change }] as const;
          } catch {
            // Behåll senast kända kurs om en enskild aktiekurs inte kan hämtas.
            return null;
          }
        })),
        // Svenska aktier behöver DataCedar (Alpha Vantage känner inte igen t.ex.
        // VOLV-B). AAPL är den enda amerikanska katalogaktien.
        Promise.all(heldStockSymbols.map(async (symbol) => {
          try {
            if (symbol !== "AAPL") {
              const matches = await api<SwedishStock[]>(`/datacedar/stocks?query=${encodeURIComponent(symbol)}`);
              const match = matches.find((item) => item.symbol === symbol) ?? matches[0];
              return match && Number.isFinite(match.close) && match.close > 0
                ? [symbol, { price: match.close, change: 0 }] as const
                : null;
            }
            const quote = await api<StockQuote>(`/stocks/${encodeURIComponent(symbol)}`);
            const price = Number(quote.price);
            const change = Number(quote.changePercent);
            // Alpha Vantage rapporterar AAPL i USD medan resten av gränssnittet
            // räknar i SEK. Övriga kurser används bara när de redan är i SEK.
            const priceInSek = symbol === "AAPL" ? price * 10.75 : price;
            return Number.isFinite(priceInSek) && priceInSek > 0
              ? [symbol, { price: priceInSek, change: Number.isFinite(change) ? change : 0 }] as const
              : null;
          } catch {
            return null;
          }
        })),
      ]);
      const next: Record<string, { price: number; change: number }> = {};
      for (const [id, sym] of Object.entries(CRYPTO_IDS)) {
        if (data[id]) next[sym] = { price: data[id].sek, change: data[id].sek_24h_change };
      }
      for (const quote of dailyQuotes) if (quote) next[quote[0]] = quote[1];
      for (const quote of liveStockQuotes) if (quote) next[quote[0]] = quote[1];
      setLive((previous) => ({ ...previous, ...next }));
    } catch {
      setMarketError("Kunde inte hämta kurser. Visar exempeldata.");
    } finally {
      setMarketLoading(false);
    }
  }, [extraAssets, portfolio]);

  useEffect(() => {
    loadMarket();
    const t = setInterval(loadMarket, 10_000);
    return () => clearInterval(t);
  }, [loadMarket]);

  const userId = user?.id;
  const loadPortfolio = useCallback(async () => {
    if (!userId) return;
    setPortfolioError("");
    try {
      const [p, t] = await Promise.all([
        api<ApiPortfolio>(`/portfolio/user/${userId}`),
        api<ApiTransaction[]>(`/portfolio/user/${userId}/transactions`),
      ]);
      setPortfolio(p);
      setTransactions(t);
    } catch (e) {
      setPortfolioError(e instanceof Error ? e.message : "Kunde inte hämta portföljen.");
    } finally {
      setPortfolioLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadPortfolio(); }, [loadPortfolio]);

  const assets = useMemo<MarketAsset[]>(() => {
    // Kurser kan komma för en aktie som ligger i databasen men ännu inte har
    // lagts till i katalogen, till exempel INVE-A eller AZN. Behåll därför
    // både extra sökresultat och faktiska innehav när listan byggs.
    const source = [...CATALOG, ...extraAssets];
    const holdingsBySymbol = new Map((portfolio?.holdings ?? []).map((holding) => [holding.symbol, holding]));
    const known = new Set<string>();
    const merged = source.reduce<MarketAsset[]>((result, asset) => {
      if (known.has(asset.symbol)) return result;
      known.add(asset.symbol);
      const quote = live[asset.symbol];
      const holding = holdingsBySymbol.get(asset.symbol);
      // Avoid valuing an existing position with a demo catalog price if its live quote is unavailable.
      result.push(quote
        ? { ...asset, ...quote, live: true }
        : holding
          ? { ...asset, price: holding.averagePurchasePrice, change: 0, live: false }
          : asset);
      return result;
    }, []);

    for (const holding of portfolio?.holdings ?? []) {
      if (known.has(holding.symbol)) continue;
      const quote = live[holding.symbol];
      merged.push({
        symbol: holding.symbol,
        name: holding.name,
        type: Object.values(CRYPTO_IDS).includes(holding.symbol) ? "Krypto" : "Aktie",
        price: quote?.price ?? holding.averagePurchasePrice,
        change: quote?.change ?? 0,
        info: "Kurs hämtas för ett innehav i din portfölj.",
        live: !!quote,
      });
      known.add(holding.symbol);
    }
    return merged;
  }, [live, extraAssets, portfolio]);

  const assetBySymbol = useCallback((s: string) => assets.find((a) => a.symbol === s), [assets]);

  const stats = useMemo<Stats>(() => {
    const balance = portfolio?.balance ?? 0;
    const rows = (portfolio?.holdings ?? []).map((h) => {
      const asset = assets.find((a) => a.symbol === h.symbol);
      const p = asset?.live ? asset.price : h.averagePurchasePrice;
      return { holding: h, asset, price: p, value: p * h.quantity, dev: (p / h.averagePurchasePrice - 1) * 100 };
    });
    const byType = { Aktie: 0, Fond: 0, Krypto: 0 };
    rows.forEach((r) => { byType[r.asset?.type ?? "Aktie"] += r.value; });
    const holdingsValue = rows.reduce((s, r) => s + r.value, 0);
    const invested = rows.reduce((s, r) => s + r.holding.investedAmount, 0);
    const total = balance + holdingsValue;
    const previousHoldingsValue = rows.reduce((sum, row) => {
      const dailyChange = row.asset?.live ? row.asset.change : 0;
      const dailyFactor = 1 + dailyChange / 100;
      return sum + (dailyFactor > 0 ? row.value / dailyFactor : row.value);
    }, 0);
    const dailyProfit = holdingsValue - previousHoldingsValue;
    const dailyReturnPct = previousHoldingsValue > 0 ? (dailyProfit / previousHoldingsValue) * 100 : 0;
    // Startkapitalet kommer från databasen; lokala inställningen är reserv för äldre konton.
    const startCapital = portfolio?.startingCapital && portfolio.startingCapital > 0 ? portfolio.startingCapital : settings.startCapital;
    const profit = total - startCapital;
    const returnPct = portfolio && startCapital ? (profit / startCapital) * 100 : 0;
    return {
      balance, invested, holdingsValue, total, startCapital, profit, returnPct, dailyProfit, dailyReturnPct, rows, byType,
      series: makeSeries(`portfolio-${userId}`, total || startCapital, returnPct, 12),
    };
  }, [portfolio, assets, settings.startCapital, userId]);

  const latestTotal = useRef(stats.total);
  latestTotal.current = stats.total;

  useEffect(() => {
    setHistoryReady(false);
    if (!userId) {
      historyRef.current = [];
      setPortfolioHistory([]);
      setHistoryReady(true);
      return;
    }
    try {
      const saved = localStorage.getItem(`vm_portfolio_history_v2_${userId}`);
      const parsed = saved ? JSON.parse(saved) as PortfolioPoint[] : [];
      const compacted = compactPortfolioHistory(Array.isArray(parsed) ? parsed : [], Date.now());
      historyRef.current = compacted;
      setPortfolioHistory(compacted);
    } catch {
      historyRef.current = [];
      setPortfolioHistory([]);
    }
    setHistoryReady(true);
  }, [userId]);

  useEffect(() => {
    if (!userId || !portfolio || portfolioLoading || !historyReady) return;
    const record = () => {
      const now = Date.now();
      const previous = historyRef.current.at(-1);
      if (previous && now - previous.at < 60_000) return;
      const compacted = compactPortfolioHistory([...historyRef.current, { at: now, total: latestTotal.current }], now);
      historyRef.current = compacted;
      setPortfolioHistory(compacted);
      try { localStorage.setItem(`vm_portfolio_history_v2_${userId}`, JSON.stringify(compacted)); } catch { /* Fortsätt utan lokal historik. */ }
    };
    record();
    const interval = setInterval(record, 60_000);
    return () => clearInterval(interval);
  }, [userId, portfolio, portfolioLoading, historyReady]);

  const value: DataCtx = {
    assets, marketLoading, marketError, reloadMarket: loadMarket,
    portfolio, transactions, portfolioLoading, portfolioError, reloadPortfolio: loadPortfolio, portfolioHistory,
    assetBySymbol, stats,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useData måste användas inom DataProvider");
  return c;
}
