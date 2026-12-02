export type AssetType = "Aktie" | "Fond" | "Krypto";

export type MarketAsset = {
  symbol: string;
  name: string;
  type: AssetType;
  price: number; // SEK
  change: number; // %
  info: string;
  sid?: string; // DataCedar-id för sökta aktier
  live?: boolean;
};

// Exempeldata enligt Figma-designen. Krypto uppdateras med riktiga priser från backend.
export const CATALOG: MarketAsset[] = [
  { symbol: "AAPL", name: "Apple", type: "Aktie", price: 2140.2, change: 1.2, info: "Teknikbolag med fokus på konsumentelektronik och tjänster." },
  { symbol: "VOLV-B", name: "Volvo B", type: "Aktie", price: 268.1, change: -0.6, info: "Svensk tillverkare av lastbilar, bussar och anläggningsmaskiner." },
  { symbol: "INVE-B", name: "Investor B", type: "Aktie", price: 281.3, change: 0.8, info: "Svenskt investmentbolag med ägande i många stora börsbolag." },
  { symbol: "ERIC-B", name: "Ericsson B", type: "Aktie", price: 82.15, change: -1.4, info: "Svensk leverantör av telekom- och nätverksutrustning." },
  { symbol: "GLOB-IDX", name: "Global Index Fond", type: "Fond", price: 412.6, change: 0.4, info: "Bred indexfond som följer utvecklingen på världens aktiemarknader." },
  { symbol: "BTC", name: "Bitcoin", type: "Krypto", price: 702300, change: 2.9, info: "Den största kryptovalutan, en decentraliserad digital valuta." },
  { symbol: "ETH", name: "Ethereum", type: "Krypto", price: 31480, change: -1.1, info: "Kryptovaluta och plattform för smarta kontrakt." },
  { symbol: "SOL", name: "Solana", type: "Krypto", price: 1650, change: 0.5, info: "Snabb blockkedja för decentraliserade applikationer." },
];

export const CRYPTO_IDS: Record<string, string> = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL" };

// ---------- Exempeldata för delar som backend ännu saknar ----------
export type Competition = {
  id: string; name: string; participants: number; start: string; end: string;
  status: "Aktiv" | "Kommande" | "Avslutad"; joined: boolean; placement?: number;
  ret?: number; total?: number; isPrivate?: boolean; open?: boolean; daysLeft?: number; leader?: number;
};

export const COMPETITIONS: Competition[] = [
  { id: "hostkampen", name: "Höstkampen", participants: 248, start: "1 okt", end: "15 dec", status: "Aktiv", joined: true, placement: 12, ret: 4.1, open: true, daysLeft: 19, leader: 17.2 },
  { id: "kryptoveckan", name: "Kryptoveckan (privat)", participants: 8, start: "24 nov", end: "30 nov", status: "Aktiv", joined: true, placement: 2, ret: 9.3, isPrivate: true, daysLeft: 0, leader: 11.0 },
  { id: "vinterrallyt", name: "Vinterrallyt", participants: 96, start: "1 dec", end: "31 jan", status: "Kommande", joined: false },
  { id: "julfonden", name: "Julfonden", participants: 40, start: "10 dec", end: "24 dec", status: "Kommande", joined: true },
  { id: "oktoberlopet", name: "Oktoberloppet", participants: 180, start: "1 okt", end: "31 okt", status: "Avslutad", joined: true, placement: 5, total: 180, ret: 6.8 },
  { id: "sommarcupen", name: "Sommarcupen", participants: 150, start: "1 jun", end: "31 aug", status: "Avslutad", joined: true, placement: 31, total: 150, ret: -1.2 },
];

export const COMP_BOARD = [
  { rank: 1, user: "vargen", value: 117200, ret: 17.2 },
  { rank: 2, user: "nora_k", value: 114600, ret: 14.6 },
  { rank: 3, user: "tradex", value: 112900, ret: 12.9 },
  { rank: 12, user: "anna", value: 104100, ret: 4.1 },
];

export const GLOBAL_BOARD = [
  { rank: 1, user: "vargen", value: 3120400, ret: 212.0 },
  { rank: 2, user: "nora_k", value: 161300, ret: 61.3 },
  { rank: 3, user: "tradex", value: 1402000, ret: 40.2 },
  { rank: 4, user: "mia_b", value: 95100, ret: -4.9 },
];

export const EVENTS = [
  { text: "BTC nådde 700 000 kr", time: "09:10" },
  { text: "Du är nu 12:a i Höstkampen", time: "Igår" },
  { text: "Ny tävling: Vinterrallyt", time: "Igår" },
];

export const ADMIN_USERS = [
  { name: "anna", email: "anna@exempel.se", active: true },
  { name: "tradex", email: "t@exempel.se", active: true },
  { name: "spam01", email: "s@exempel.se", active: false },
];

export const ADMIN_LOG = [
  { time: "10:12", admin: "admin1", text: "Stängde av konto spam01" },
  { time: "09:40", admin: "admin2", text: "Skapade tävlingen Vinterrallyt" },
];
