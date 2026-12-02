import { describe, expect, test } from "bun:test";
import {
  methodForAsset,
  matchesExpectedAmount,
  paymentVerificationMode,
  resolvePaymentAsset,
  type ConfiguredPaymentMethod,
} from "./methods";

describe("admin-configured payment methods", () => {
  test("an explicit coin and network select the matching checkout asset", () => {
    const method: ConfiguredPaymentMethod = {
      id: "stablecoin-solana",
      label: "Stablecoin",
      type: "crypto",
      value: "wallet-address",
      asset: "usdt_spl",
    };

    expect(resolvePaymentAsset(method)).toBe("usdt_spl");
  });

  test("legacy crypto labels continue to resolve to their prior asset", () => {
    expect(
      resolvePaymentAsset({
        id: "legacy-trc",
        label: "USDT TRC20",
        type: "crypto",
        value: "wallet-address",
      }),
    ).toBe("usdt_trc20");
  });

  test("UPI requires admin review while supported crypto is auto-verified", () => {
    expect(paymentVerificationMode("upi")).toBe("manual");
    expect(paymentVerificationMode("ltc")).toBe("automatic");
    expect(paymentVerificationMode("sol")).toBe("automatic");
    expect(paymentVerificationMode("trx")).toBe("automatic");
    expect(paymentVerificationMode("usdt_trc20")).toBe("automatic");
    expect(paymentVerificationMode("usdt_spl")).toBe("automatic");
  });

  test("checkout finds only a configured method for the selected asset", () => {
    const methods: ConfiguredPaymentMethod[] = [
      { id: "ltc", label: "Litecoin", type: "crypto", value: "ltc-wallet", asset: "ltc" },
      { id: "sol", label: "Solana", type: "crypto", value: "", asset: "sol" },
    ];

    expect(methodForAsset(methods, "ltc")?.value).toBe("ltc-wallet");
    expect(methodForAsset(methods, "sol")).toBeUndefined();
  });

  test("on-chain matching accepts only transfers within the existing two-percent band", () => {
    expect(matchesExpectedAmount("10000", "10200")).toBe(true);
    expect(matchesExpectedAmount("10000", "9800")).toBe(true);
    expect(matchesExpectedAmount("10000", "10201")).toBe(false);
    expect(matchesExpectedAmount("10000", "9799")).toBe(false);
    expect(matchesExpectedAmount("0", "10000")).toBe(false);
  });
});