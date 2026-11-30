
"use client";

import { useCallback, useEffect, useState } from "react";

type CryptoPrice = {
  usd: number;
  usd_24h_change: number;
  sek: number;
  sek_24h_change: number;
};

type CryptoPrices = {
  bitcoin: CryptoPrice;
  ethereum: CryptoPrice;
  solana: CryptoPrice;
};

type SwedishStock = {
  name: string;
  symbol: string;
  sid: string;
  close: number;
  date: string;
};

const transactions = [
  { name: "Apple", type: "Köp", date: "Idag, 10:42", amount: "-2 453 kr" },
  { name: "Bitcoin", type: "Köp", date: "Igår, 15:20", amount: "-5 000 kr" },
  { name: "NVIDIA", type: "Sälj", date: "Igår, 11:08", amount: "+1 820 kr" },
];

export default function Home() {
  const [cryptoPrices, setCryptoPrices] = useState<CryptoPrices | null>(null);
  const [cryptoError, setCryptoError] = useState("");
  const [loadingCrypto, setLoadingCrypto] = useState(true);

  const [stocks, setStocks] = useState<SwedishStock[]>([]);
  const [stockError, setStockError] = useState("");
  const [loadingStock, setLoadingStock] = useState(false);

  const [search, setSearch] = useState("");
  const [searchMessage, setSearchMessage] = useState("");

  function formatPrice(price: number) {
    return new Intl.NumberFormat("sv-SE", {
      style: "currency",
      currency: "SEK",
      maximumFractionDigits: 2,
    }).format(price);
  }

  const searchStocks = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setLoadingStock(true);
    setStockError("");
    setSearchMessage("");

    try {
      const response = await fetch(
        `http://localhost:5250/api/datacedar/stocks?query=${encodeURIComponent(query)}`
      );

      if (!response.ok) {
        throw new Error("Kunde inte hämta svenska aktier.");
      }

      const data: SwedishStock[] = await response.json();

      setStocks((previousStocks) => {
        const updatedStocks = [...previousStocks];

        data.forEach((newStock) => {
          const index = updatedStocks.findIndex(
            (stock) => stock.sid === newStock.sid
          );

          if (index >= 0) {
            updatedStocks[index] = newStock;
          } else {
            updatedStocks.push(newStock);
          }
        });

        return updatedStocks;
      });

      setSearchMessage(
        data.length === 0
          ? "Inga aktier hittades."
          : `${data.length} aktier hittades.`
      );
    } catch (error) {
      setStockError(
        error instanceof Error
          ? error.message
          : "Något gick fel vid aktiesökningen."
      );
    } finally {
      setLoadingStock(false);
    }
  }, []);

  // ÄNDRAD USEEFFECT
  useEffect(() => {
    let ignore = false;

    async function loadData() {
      // Hämta kryptopriser
      try {
        const cryptoResponse = await fetch(
          "http://localhost:5250/api/crypto/prices"
        );

        if (!cryptoResponse.ok) {
          throw new Error("Kunde inte hämta kryptopriser.");
        }

        const cryptoData: CryptoPrices = await cryptoResponse.json();

        if (!ignore) {
          setCryptoPrices(cryptoData);
        }
      } catch {
        if (!ignore) {
          setCryptoError("Kunde inte hämta kryptopriser.");
        }
      } finally {
        if (!ignore) {
          setLoadingCrypto(false);
        }
      }

      // Hämta svenska aktier
      try {
        const queries = ["Investor", "Volvo"];

        const results = await Promise.all(
          queries.map(async (query) => {
            const response = await fetch(
              `http://localhost:5250/api/datacedar/stocks?query=${encodeURIComponent(query)}`
            );

            if (!response.ok) {
              throw new Error("Kunde inte hämta svenska aktier.");
            }

            return (await response.json()) as SwedishStock[];
          })
        );

        const allStocks = results.flat();

        const uniqueStocks = Array.from(
          new Map(allStocks.map((stock) => [stock.sid, stock])).values()
        );

        if (!ignore) {
          setStocks(uniqueStocks);
        }
      } catch {
        if (!ignore) {
          setStockError("Kunde inte hämta svenska aktier.");
        }
      }
    }

    loadData();

    return () => {
      ignore = true;
    };
  }, []);
  // SLUT PÅ ÄNDRAD USEEFFECT

  const marketAssets = cryptoPrices
    ? [
        {
          name: "Bitcoin",
          symbol: "BTC",
          price: cryptoPrices.bitcoin.sek,
          change: cryptoPrices.bitcoin.sek_24h_change,
        },
        {
          name: "Ethereum",
          symbol: "ETH",
          price: cryptoPrices.ethereum.sek,
          change: cryptoPrices.ethereum.sek_24h_change,
        },
        {
          name: "Solana",
          symbol: "SOL",
          price: cryptoPrices.solana.sek,
          change: cryptoPrices.solana.sek_24h_change,
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#0b0e13] text-white">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#10141c] p-6 md:flex md:flex-col">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-xl font-bold text-black">
              V
            </div>
            <div>
              <h1 className="text-lg font-bold">Virtual Market</h1>
              <p className="text-xs text-gray-500">Trading simulator</p>
            </div>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Meny
          </p>

          <nav className="space-y-2">
            {[
              ["▦", "Översikt"],
              ["↗", "Marknad"],
              ["◫", "Min portfölj"],
              ["⇄", "Transaktioner"],
              ["☆", "Favoriter"],
              ["♙", "Tävlingar"],
            ].map(([icon, label], index) => (
              <a
                key={label}
                href="#"
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  index === 0
                    ? "bg-emerald-500/10 font-semibold text-emerald-400"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-lg">{icon}</span>
                {label}
              </a>
            ))}
          </nav>

          <div className="mt-auto rounded-xl border border-white/10 bg-[#171d27] p-4">
            <p className="text-sm font-semibold">Virtuella pengar</p>
            <p className="mt-1 text-xs text-gray-400">
              Träna på investeringar utan riktiga pengar.
            </p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-white/10 px-5 py-5 md:px-8">
            <div>
              <h2 className="text-xl font-semibold">Översikt</h2>
              <p className="text-sm text-gray-500">
                Välkommen till din handelsplattform
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button className="rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/5">
                ♧ Notiser
              </button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#263342] font-semibold">
                R
              </div>
            </div>
          </header>

          <div className="space-y-8 p-5 md:p-8">
            <div>
              <h3 className="text-2xl font-bold">Din portfölj</h3>
              <p className="mt-1 text-sm text-gray-500">
                Här ser du hur dina virtuella investeringar utvecklas.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Totalt portföljvärde</p>
                <p className="mt-3 text-2xl font-bold">125 450 kr</p>
                <p className="mt-2 text-sm text-emerald-400">+5,45% totalt</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Tillgängligt saldo</p>
                <p className="mt-3 text-2xl font-bold">75 450 kr</p>
                <p className="mt-2 text-sm text-gray-500">Virtuella pengar</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Total vinst/förlust</p>
                <p className="mt-3 text-2xl font-bold text-emerald-400">
                  +5 450 kr
                </p>
                <p className="mt-2 text-sm text-emerald-400">+4,54%</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Antal innehav</p>
                <p className="mt-3 text-2xl font-bold">4</p>
                <p className="mt-2 text-sm text-gray-500">Olika tillgångar</p>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5 xl:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">Portföljutveckling</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Ditt portföljvärde över tid
                    </p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    {["1D", "1V", "1M", "1Å", "ALLT"].map((period, index) => (
                      <button
                        key={period}
                        className={`rounded-lg px-3 py-2 ${
                          index === 2
                            ? "bg-emerald-500 text-black"
                            : "bg-white/5 text-gray-400 hover:bg-white/10"
                        }`}
                      >
                        {period}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-8">
                  <svg
                    viewBox="0 0 700 220"
                    className="h-56 w-full"
                    preserveAspectRatio="none"
                  >
                    {[40, 90, 140, 190].map((y) => (
                      <line
                        key={y}
                        x1="0"
                        y1={y}
                        x2="700"
                        y2={y}
                        stroke="#29313d"
                        strokeWidth="1"
                        strokeDasharray="4 6"
                      />
                    ))}
                    <polyline
                      points="0,170 65,150 120,160 180,115 240,130 300,95 360,110 420,75 480,95 540,55 600,70 650,35 700,45"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>1 nov</span>
                    <span>7 nov</span>
                    <span>14 nov</span>
                    <span>21 nov</span>
                    <span>30 nov</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <h3 className="font-semibold">Marknadens rörelser</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Kryptopriser från CoinGecko
                </p>

                <div className="mt-5 space-y-5">
                  {loadingCrypto && (
                    <p className="text-sm text-gray-400">
                      Hämtar kryptopriser...
                    </p>
                  )}

                  {cryptoError && (
                    <p className="text-sm text-red-400">{cryptoError}</p>
                  )}

                  {marketAssets.map((asset) => (
                    <div
                      key={asset.symbol}
                      className="flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold">{asset.name}</p>
                        <p className="text-xs text-gray-500">{asset.symbol}</p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {formatPrice(asset.price)}
                        </p>
                        <p
                          className={`text-xs ${
                            asset.change >= 0
                              ? "text-emerald-400"
                              : "text-red-400"
                          }`}
                        >
                          {asset.change >= 0 ? "+" : ""}
                          {asset.change.toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
              <div className="mb-5">
                <h3 className="font-semibold">Svenska aktiemarknaden</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Sök och hämta svenska aktier direkt från DataCedar.
                </p>
              </div>

              <form
                className="mb-5 flex flex-col gap-3 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  searchStocks(search);
                }}
              >
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Sök aktie, t.ex. Saab, Ericsson eller H&M..."
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b0e13] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-emerald-500"
                />

                <button
                  type="submit"
                  disabled={loadingStock || !search.trim()}
                  className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-black hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loadingStock ? "Söker..." : "Sök aktier"}
                </button>
              </form>

              <div className="mb-5 flex flex-wrap gap-2">
                {["Saab", "Ericsson", "H&M", "Atlas Copco", "SEB"].map(
                  (company) => (
                    <button
                      key={company}
                      onClick={() => {
                        setSearch(company);
                        searchStocks(company);
                      }}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5"
                    >
                      {company}
                    </button>
                  )
                )}
              </div>

              {loadingStock && (
                <p className="mb-4 text-sm text-gray-400">
                  Hämtar aktier...
                </p>
              )}

              {stockError && (
                <p className="mb-4 text-sm text-red-400">{stockError}</p>
              )}

              {searchMessage && (
                <p className="mb-4 text-sm text-gray-400">{searchMessage}</p>
              )}

              {stocks.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-500">
                        <th className="pb-3 font-medium">Företag</th>
                        <th className="pb-3 font-medium">Symbol</th>
                        <th className="pb-3 font-medium">Senaste handelsdag</th>
                        <th className="pb-3 text-right font-medium">Kurs</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stocks.map((stock) => (
                        <tr
                          key={stock.sid}
                          className="border-b border-white/5 last:border-0"
                        >
                          <td className="py-4 font-medium">{stock.name}</td>
                          <td className="py-4 text-gray-400">{stock.symbol}</td>
                          <td className="py-4 text-gray-500">{stock.date}</td>
                          <td className="py-4 text-right font-semibold">
                            {formatPrice(stock.close)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                !loadingStock && (
                  <p className="text-sm text-gray-500">
                    Sök efter ett företag för att visa aktiekurser.
                  </p>
                )
              )}

              <p className="mt-4 text-xs text-gray-600">
                Kurserna visar senaste tillgängliga historiska stängningskurs,
                inte garanterade realtidskurser.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Senaste transaktioner</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Dina senaste köp och försäljningar
                  </p>
                </div>
                <button className="text-sm text-emerald-400 hover:text-emerald-300">
                  Visa alla
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-gray-500">
                      <th className="pb-3 font-medium">Tillgång</th>
                      <th className="pb-3 font-medium">Typ</th>
                      <th className="pb-3 font-medium">Datum</th>
                      <th className="pb-3 text-right font-medium">Belopp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr
                        key={`${transaction.name}-${transaction.date}`}
                        className="border-b border-white/5 last:border-0"
                      >
                        <td className="py-4 font-medium">{transaction.name}</td>
                        <td className="py-4 text-gray-400">{transaction.type}</td>
                        <td className="py-4 text-gray-500">{transaction.date}</td>
                        <td
                          className={`py-4 text-right font-medium ${
                            transaction.type === "Sälj"
                              ? "text-emerald-400"
                              : "text-white"
                          }`}
                        >
                          {transaction.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="pb-4 text-center text-xs text-gray-600">
              Virtual Market · Simulerad handel med virtuella pengar
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
