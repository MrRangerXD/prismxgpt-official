import type { PaymentAsset } from "./methods";

export type AssetCfg = {
  chain: "upi" | "utxo" | "solana" | "tron";
  label: string;
  symbol: string;
  network: string;
  decimals: number;
  confirmations: number;
  jitter: number;
  address?: string;
  contract?: string;
};

export const ASSETS: Record<PaymentAsset, AssetCfg> = {
  upi: {
    chain: "upi", label: "UPI", symbol: "INR", network: "UPI",
    decimals: 2, confirmations: 0, jitter: 0,
  },
  usdt_trc20: {
    chain: "tron", label: "USDT (TRC20)", symbol: "USDT", network: "TRON",
    decimals: 6, confirmations: 3, jitter: 400000,
    contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  },
  usdt_spl: {
    chain: "solana", label: "USDT (SPL)", symbol: "USDT", network: "Solana",
    decimals: 6, confirmations: 32, jitter: 90000,
    contract: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  },
  ltc: {
    chain: "utxo", label: "Litecoin", symbol: "LTC", network: "Litecoin",
    decimals: 8, confirmations: 2, jitter: 5000,
  },
  sol: {
    chain: "solana", label: "Solana", symbol: "SOL", network: "Solana",
    decimals: 9, confirmations: 32, jitter: 90000,
  },
  trx: {
    chain: "tron", label: "TRON", symbol: "TRX", network: "TRON",
    decimals: 6, confirmations: 3, jitter: 400000,
  },
};

/** Assets with a configured address, or UPI when its address is configured. */
export function availableAssets(addresses: Partial<Record<PaymentAsset, string>>): AssetCfg[] {
  return Object.entries(ASSETS)
    .filter(([key]) => Boolean(addresses[key as PaymentAsset]?.trim()))
    .map(([, cfg]) => cfg);
}
