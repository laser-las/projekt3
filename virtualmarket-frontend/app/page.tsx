
"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = "http://localhost:5250/api";
const USER_ID = 1;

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

type Holding = {
  assetId: number;
  name: string;
  symbol: string;
  quantity: number;
  averagePurchasePrice: number;
  investedAmount: number;
};

type Portfolio = {
  id: number;
  balance: number;
  currency: string;
  holdings: Holding[];
};

type Transaction = {
  id: number;
  type: string;
  quantity: number;
  price: number;
  totalAmount: number;
  createdAt: string;
  assetName: string;
  assetSymbol: string;
};

export default function Home() {
  const [cryptoPrices, setCryptoPrices] = useState<CryptoPrices | null>(null);
  const [cryptoError, setCryptoError] = useState("");
  const [loadingCrypto, setLoadingCrypto] = useState(true);

  const [stocks, setStocks] = useState<SwedishStock[]>([]);
  const [stockError, setStockError] = useState("");
  const [loadingStock, setLoadingStock] = useState(false);

  const [search, setSearch] = useState("");
  const [searchMessage, setSearchMessage] = useState("");

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [portfolioError, setPortfolioError] = useState("");
  const [loadingPortfolio, setLoadingPortfolio] = useState(true);

  function formatPrice(price: number) {
    return new Intl.NumberFormat("sv-SE", {
      style: "currency",
      currency: "SEK",
      maximumFractionDigits: 2,
    }).format(price);
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("sv-SE", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const searchStocks = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setLoadingStock(true);
    setStockError("");
    setSearchMessage("");

    try {
      const response = await fetch(
        `${API_URL}/datacedar/stocks?query=${encodeURIComponent(query)}`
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

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      // Hämta kryptopriser
      try {
        const response = await fetch(`${API_URL}/crypto/prices`);

        if (!response.ok) {
          throw new Error("Kunde inte hämta kryptopriser.");
        }

        const data: CryptoPrices = await response.json();

        if (!ignore) {
          setCryptoPrices(data);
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
              `${API_URL}/datacedar/stocks?query=${encodeURIComponent(query)}`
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

      // Hämta portfölj och transaktioner
      try {
        const [portfolioResponse, transactionResponse] = await Promise.all([
          fetch(`${API_URL}/portfolio/user/${USER_ID}`),
          fetch(`${API_URL}/portfolio/user/${USER_ID}/transactions`),
        ]);

        if (!portfolioResponse.ok) {
          throw new Error("Kunde inte hämta portföljen.");
        }

        if (!transactionResponse.ok) {
          throw new Error("Kunde inte hämta transaktionerna.");
        }

        const portfolioData: Portfolio = await portfolioResponse.json();
        const transactionData: Transaction[] =
          await transactionResponse.json();

        if (!ignore) {
          setPortfolio(portfolioData);
          setTransactions(transactionData);
        }
      } catch (error) {
        if (!ignore) {
          setPortfolioError(
            error instanceof Error
              ? error.message
              : "Kunde inte hämta kontouppgifterna."
          );
        }
      } finally {
        if (!ignore) {
          setLoadingPortfolio(false);
        }
      }
    }

    loadData();

    return () => {
      ignore = true;
    };
  }, []);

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

  const totalInvested =
    portfolio?.holdings.reduce(
      (total, holding) => total + holding.investedAmount,
      0
    ) ?? 0;

  const portfolioValue = (portfolio?.balance ?? 0) + totalInvested;
  const holdingCount = portfolio?.holdings.length ?? 0;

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

            {portfolioError && (
              <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                {portfolioError}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">
                  Portföljvärde enligt inköpspris
                </p>
                <p className="mt-3 text-2xl font-bold">
                  {loadingPortfolio
                    ? "Laddar..."
                    : formatPrice(portfolioValue)}
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Saldo + inköpsvärde
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Tillgängligt saldo</p>
                <p className="mt-3 text-2xl font-bold">
                  {loadingPortfolio
                    ? "Laddar..."
                    : formatPrice(portfolio?.balance ?? 0)}
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Virtuella pengar
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Investerat belopp</p>
                <p className="mt-3 text-2xl font-bold">
                  {loadingPortfolio ? "Laddar..." : formatPrice(totalInvested)}
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Baserat på inköpspris
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5">
                <p className="text-sm text-gray-400">Antal innehav</p>
                <p className="mt-3 text-2xl font-bold">
                  {loadingPortfolio ? "Laddar..." : holdingCount}
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Olika tillgångar
                </p>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#141a23] p-5 xl:col-span-2">
                <h3 className="font-semibold">Mina innehav</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Aktier som finns i din portfölj
                </p>

                {loadingPortfolio ? (
                  <p className="mt-5 text-sm text-gray-400">
                    Hämtar innehav...
                  </p>
                ) : portfolio?.holdings.length ? (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[500px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-gray-500">
                          <th className="pb-3 font-medium">Tillgång</th>
                          <th className="pb-3 font-medium">Antal</th>
                          <th className="pb-3 font-medium">Inköpspris</th>
                          <th className="pb-3 text-right font-medium">
                            Investerat
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.holdings.map((holding) => (
                          <tr
                            key={holding.assetId}
                            className="border-b border-white/5 last:border-0"
                          >
                            <td className="py-4">
                              <p className="font-medium">{holding.name}</p>
                              <p className="text-xs text-gray-500">
                                {holding.symbol}
                              </p>
                            </td>
                            <td className="py-4">{holding.quantity}</td>
                            <td className="py-4">
                              {formatPrice(holding.averagePurchasePrice)}
                            </td>
                            <td className="py-4 text-right font-medium">
                              {formatPrice(holding.investedAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-gray-500">
                    Du har inga aktier i din portfölj ännu.
                  </p>
                )}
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
                        <th className="pb-3 font-medium">
                          Senaste handelsdag
                        </th>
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
              <div className="mb-5">
                <div>
                  <h3 className="font-semibold">Senaste transaktioner</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Dina senaste köp och försäljningar från databasen
                  </p>
                </div>
              </div>

              {loadingPortfolio ? (
                <p className="text-sm text-gray-400">
                  Hämtar transaktioner...
                </p>
              ) : transactions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-500">
                        <th className="pb-3 font-medium">Tillgång</th>
                        <th className="pb-3 font-medium">Typ</th>
                        <th className="pb-3 font-medium">Datum</th>
                        <th className="pb-3 text-right font-medium">
                          Belopp
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr
                          key={transaction.id}
                          className="border-b border-white/5 last:border-0"
                        >
                          <td className="py-4">
                            <p className="font-medium">
                              {transaction.assetName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {transaction.assetSymbol}
                            </p>
                          </td>
                          <td
                            className={`py-4 ${
                              transaction.type === "Sälj"
                                ? "text-emerald-400"
                                : "text-gray-400"
                            }`}
                          >
                            {transaction.type}
                          </td>
                          <td className="py-4 text-gray-500">
                            {formatDate(transaction.createdAt)}
                          </td>
                          <td
                            className={`py-4 text-right font-medium ${
                              transaction.type === "Sälj"
                                ? "text-emerald-400"
                                : "text-white"
                            }`}
                          >
                            {transaction.type === "Sälj" ? "+" : "-"}
                            {formatPrice(transaction.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Du har inga transaktioner ännu.
                </p>
              )}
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
