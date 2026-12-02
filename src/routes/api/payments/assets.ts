import { createFileRoute } from "@tanstack/react-router";
import { ASSETS } from "@/lib/payments/assets";

export const Route = createFileRoute("/api/payments/assets")({
  server: {
    handlers: {
      GET: async () => {
        const addresses = {
          upi: process.env.UPI_VPA,
          ltc: process.env.LTC_ADDRESS,
          sol: process.env.SOL_ADDRESS,
          trx: process.env.TRX_ADDRESS,
          usdt_trc20: process.env.TRX_ADDRESS,
          usdt_spl: process.env.SOL_ADDRESS,
        };
        const assets = Object.entries(ASSETS)
          .filter(([key]) => Boolean(addresses[key as keyof typeof addresses]?.trim()))
          .map(([key, cfg]) => ({
            id: key,
            label: cfg.label,
            symbol: cfg.symbol,
            network: cfg.network,
            confirmations: cfg.confirmations,
          }));
        return Response.json({ assets });
      },
    },
  },
});
