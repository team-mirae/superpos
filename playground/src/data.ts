export type Status = "draft" | "sent" | "paid";
export interface Invoice {
  id: string;
  number: string;
  customer: string;
  issued: string; // ISO instant
  amount: number;
  status: Status;
}

const CUSTOMERS = ["Hanbit Logistics", "Seoul Precision", "Kumo Foods", "Aurora Dental", "Daejeon Grid", "Nara Textiles", "Mori Robotics", "Busan Port Services", "Tanaka & Sons", "Gwangju Labs"];
const STATUSES: Status[] = ["draft", "sent", "paid"];

let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

export const invoices: Invoice[] = Array.from({ length: 1284 }, (_, i) => ({
  id: String(1000 + i),
  number: `INV-2026-${String(1000 + i).padStart(5, "0")}`,
  customer: CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)]!,
  issued: new Date(Date.UTC(2026, 0, 1) + Math.floor(rand() * 340) * 86400000 + Math.floor(rand() * 86400000)).toISOString(),
  amount: Math.round(rand() * 5_000_000) / 100,
  status: STATUSES[Math.floor(rand() * 3)]!,
}));

export function fakeLatency<T>(value: T, ms = 600): Promise<T> {
  return new Promise((r) => setTimeout(() => r(value), ms));
}
