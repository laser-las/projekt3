"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { type ApiUser } from "./api";
import { type Cur, money, price as fmtPriceRaw } from "./format";
import { type MarketAsset } from "./catalog";

export type Settings = {
  currency: Cur; startCapital: number;
  notifications: boolean; priceAlerts: boolean; competitions: boolean;
};
export type Alert = { id: string; symbol: string; dir: ">=" | "<="; level: number };

const DEFAULTS: Settings = {
  currency: "SEK", startCapital: 100000,
  notifications: true, priceAlerts: true, competitions: false,
};

type Ctx = {
  ready: boolean;
  user: ApiUser | null;
  login: (u: ApiUser, s?: Partial<Settings>) => void;
  logout: () => void;
  updateUser: (patch: Partial<ApiUser>) => void;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  favorites: string[];
  toggleFavorite: (symbol: string) => void;
  alerts: Alert[];
  addAlert: (a: Omit<Alert, "id">) => void;
  removeAlert: (id: string) => void;
  extraAssets: MarketAsset[];
  addExtraAssets: (a: MarketAsset[]) => void;
  /** Formaterar SEK-belopp i vald visningsvaluta. */
  fmt: (sek: number, decimals?: number) => string;
  fmtPrice: (sek: number) => string;
};

const SessionContext = createContext<Ctx | null>(null);

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignoreras */ }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [extraAssets, setExtra] = useState<MarketAsset[]>([]);

  useEffect(() => {
    setUser(read<ApiUser | null>("vm_user", null));
    setSettings({ ...DEFAULTS, ...read<Partial<Settings>>("vm_settings", {}) });
    setFavorites(read<string[]>("vm_favs", ["AAPL", "BTC", "ERIC-B"]));
    setAlerts(read<Alert[]>("vm_alerts", [
      { id: "a1", symbol: "AAPL", dir: ">=", level: 2200 },
      { id: "a2", symbol: "BTC", dir: "<=", level: 650000 },
    ]));
    setExtra(read<MarketAsset[]>("vm_extra", []));
    setReady(true);
  }, []);

  const login = useCallback((u: ApiUser, s?: Partial<Settings>) => {
    setUser(u); write("vm_user", u);
    if (s) setSettings((prev) => { const n = { ...prev, ...s }; write("vm_settings", n); return n; });
  }, []);
  const logout = useCallback(() => { setUser(null); localStorage.removeItem("vm_user"); }, []);
  const updateUser = useCallback((p: Partial<ApiUser>) => {
    setUser((prev) => { if (!prev) return prev; const n = { ...prev, ...p }; write("vm_user", n); return n; });
  }, []);
  const updateSettings = useCallback((p: Partial<Settings>) => {
    setSettings((prev) => { const n = { ...prev, ...p }; write("vm_settings", n); return n; });
  }, []);
  const toggleFavorite = useCallback((s: string) => {
    setFavorites((prev) => { const n = prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]; write("vm_favs", n); return n; });
  }, []);
  const addAlert = useCallback((a: Omit<Alert, "id">) => {
    setAlerts((prev) => { const n = [...prev, { ...a, id: crypto.randomUUID() }]; write("vm_alerts", n); return n; });
  }, []);
  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => { const n = prev.filter((x) => x.id !== id); write("vm_alerts", n); return n; });
  }, []);
  const addExtraAssets = useCallback((list: MarketAsset[]) => {
    setExtra((prev) => {
      const map = new Map(prev.map((a) => [a.symbol, a]));
      list.forEach((a) => map.set(a.symbol, a));
      const n = [...map.values()].slice(-50);
      write("vm_extra", n);
      return n;
    });
  }, []);

  const value = useMemo<Ctx>(() => ({
    ready, user, login, logout, updateUser, settings, updateSettings, favorites, toggleFavorite,
    alerts, addAlert, removeAlert, extraAssets, addExtraAssets,
    fmt: (sek, d) => money(sek, settings.currency, d),
    fmtPrice: (sek) => fmtPriceRaw(sek, settings.currency),
  }), [ready, user, login, logout, updateUser, settings, updateSettings, favorites, toggleFavorite,
       alerts, addAlert, removeAlert, extraAssets, addExtraAssets]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const c = useContext(SessionContext);
  if (!c) throw new Error("useSession måste användas inom SessionProvider");
  return c;
}
