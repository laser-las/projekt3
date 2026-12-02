// Samma origin gör att appen kan delas via en tunnel utan att besökarens
// `localhost` av misstag pekar på deras egen dator.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export class ApiError extends Error {}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError("Kunde inte nå servern. Kontrollera att backend körs.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      body?.message ??
      (body?.errors ? Object.values<string[]>(body.errors).flat()[0] : null) ??
      "Något gick fel.";
    throw new ApiError(msg);
  }
  return body as T;
}

export const post = <T,>(path: string, data: unknown) =>
  api<T>(path, { method: "POST", body: JSON.stringify(data) });

export type ApiUser = { id: number; username: string; email: string };
export type Holding = {
  assetId: number; name: string; symbol: string;
  quantity: number; averagePurchasePrice: number; investedAmount: number;
};
export type ApiPortfolio = { id: number; balance: number; startingCapital?: number; currency: string; holdings: Holding[] };
export type ApiTransaction = {
  id: number; type: string; quantity: number; price: number; totalAmount: number;
  createdAt: string; assetName: string; assetSymbol: string;
};
export type ApiAsset = { id: number; name: string; symbol: string; type: string };
