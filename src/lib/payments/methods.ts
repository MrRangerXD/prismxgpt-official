export const PAYMENT_ASSETS = ["upi", "ltc", "sol", "trx", "usdt_trc20", "usdt_spl"] as const;

export type PaymentAsset = (typeof PAYMENT_ASSETS)[number];
export type PaymentMethodType = "url" | "qr" | "upi" | "crypto" | "text";

export type ConfiguredPaymentMethod = {
  id: string;
  label: string;
  type: PaymentMethodType;
  value: string;
  instructions?: string;
  asset?: PaymentAsset;
};

export const PAYMENT_ASSET_LABELS: Record<PaymentAsset, string> = {
  upi: "UPI",
  ltc: "Litecoin (LTC)",
  sol: "Solana (SOL)",
  trx: "TRON (TRX)",
  usdt_trc20: "USDT (TRC20)",
  usdt_spl: "USDT (SPL)",
};

export function resolvePaymentAsset(method: ConfiguredPaymentMethod): PaymentAsset | null {
  if (method.type === "upi") return "upi";
  if (method.type !== "crypto") return null;
  if (method.asset && PAYMENT_ASSETS.includes(method.asset)) return method.asset;

  // Keep old saved payment methods working while new ones use an explicit asset.
  const text = `${method.label} ${method.value}`.toLowerCase();
  if (text.includes("usdt")) {
    return text.includes("spl") || text.includes("sol") ? "usdt_spl" : "usdt_trc20";
  }
  if (text.includes("ltc") || text.includes("litecoin")) return "ltc";
  if (text.includes("trx") || text.includes("tron")) return "trx";
  if (text.includes("sol")) return "sol";
  return null;
}

export function methodForAsset(
  methods: ConfiguredPaymentMethod[],
  asset: PaymentAsset,
): ConfiguredPaymentMethod | undefined {
  return methods.find((method) => resolvePaymentAsset(method) === asset && method.value.trim());
}

export function paymentVerificationMode(asset: PaymentAsset): "manual" | "automatic" {
  return asset === "upi" ? "manual" : "automatic";
}

export function matchesExpectedAmount(expectedAtomic: string, actualAtomic: string): boolean {
  try {
    const expected = BigInt(expectedAtomic);
    const actual = BigInt(actualAtomic);
    if (expected <= 0n || actual <= 0n) return false;
    const difference = expected > actual ? expected - actual : actual - expected;
    return difference * 100n <= expected * 2n;
  } catch {
    return false;
  }
}