import { createFileRoute } from "@tanstack/react-router";
import { requireApiAuth } from "@/lib/api-auth.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ASSETS } from "@/lib/payments/assets";
import { expectedAtomic, qrPayload } from "@/lib/payments/pricing.server";
import { asPaymentClient } from "@/lib/payments/database-types";
import { methodForAsset, PAYMENT_ASSETS, type PaymentAsset } from "@/lib/payments/methods";
import { z } from "zod";

const paymentsAdmin = asPaymentClient(supabaseAdmin);

const MAX_OPEN = 3;
const MAX_PER_HOUR = 20;

type Method = { type?: string; value?: string; label?: string };

const createOrderSchema = z.object({
  planId: z.string().trim().min(1).max(100),
  asset: z.enum(PAYMENT_ASSETS),
});

export const Route = createFileRoute("/api/payments/create")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireApiAuth(request);
        if (!auth.ok) return new Response("Sign in again.", { status: 401 });

        let body: z.infer<typeof createOrderSchema>;
        try {
          body = createOrderSchema.parse(await request.json());
        } catch {
          return new Response("Choose a valid plan and supported payment method.", { status: 400 });
        }
        const { asset } = body;
        const cfg = ASSETS[asset];

        const open = await paymentsAdmin
          .from("payment_orders")
          .select("id", { count: "exact", head: true })
          .eq("user_id", auth.userId)
          .in("status", ["pending", "seen", "confirming"]);
        if ((open.count ?? 0) >= MAX_OPEN) {
          return new Response("You already have 3 open orders. Finish or let one expire.", {
            status: 429,
          });
        }

        const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
        const recent = await paymentsAdmin
          .from("payment_orders")
          .select("id", { count: "exact", head: true })
          .eq("user_id", auth.userId)
          .gte("created_at", hourAgo);
        if ((recent.count ?? 0) >= MAX_PER_HOUR) {
          return new Response("Too many orders this hour.", { status: 429 });
        }

        // Admin-authored payment methods win over env. A crypto method only
        // applies when its label or value names the asset's symbol, so an LTC
        // address is never handed out for a SOL order.
        const { data: planRow } = await supabaseAdmin
          .from("plan_settings")
          .select("payment_methods")
          .eq("id", body.planId)
          .maybeSingle();
        const methods = Array.isArray(planRow?.payment_methods)
          ? (planRow.payment_methods as Method[])
          : [];
        const environmentAddresses: Partial<Record<PaymentAsset, string>> = {
          upi: process.env.UPI_VPA,
          ltc: process.env.LTC_ADDRESS,
          sol: process.env.SOL_ADDRESS,
          trx: process.env.TRX_ADDRESS,
          usdt_trc20: process.env.TRX_ADDRESS,
          usdt_spl: process.env.SOL_ADDRESS,
        };
        const payTo = methodForAsset(methods, asset)?.value ?? environmentAddresses[asset] ?? null;
        if (!payTo) {
          return new Response(`${cfg.label} isn't configured for this plan.`, { status: 503 });
        }

        let atomic: string;
        try {
          atomic = await expectedAtomic(body.planId, cfg);
        } catch (e) {
          console.error("[payments/create] pricing failed", e);
          return new Response("Couldn't price that plan right now.", { status: 503 });
        }

        const { data, error } = await paymentsAdmin
          .from("payment_orders")
          .insert({
            user_id: auth.userId,
            plan_id: body.planId,
            asset,
            expected_atomic: atomic,
            address: payTo,
          })
          .select("id, expires_at")
          .single();

        if (error || !data) {
          console.error("[payments/create] insert failed", error);
          return new Response("Couldn't create the order.", { status: 500 });
        }

        return Response.json({
          orderId: data.id,
          asset: body.asset,
          address: payTo,
          contract: cfg.contract ?? null,
          expectedAtomic: atomic,
          decimals: cfg.decimals,
          symbol: cfg.symbol,
          network: cfg.network,
          confirmations: cfg.confirmations,
          expiresAt: data.expires_at,
          qrImage: null,
          qrPayload: qrPayload(data.id, { ...cfg, address: payTo }, atomic),
        });
      },
    },
  },
});
