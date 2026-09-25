import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Check, ChefHat, Flame, Gamepad2, Gift, Bell, XCircle } from "lucide-react";
import { CustomerShell } from "@/components/customer/CustomerShell";
import { orderQuery } from "@/lib/queries";
import { useRealtime } from "@/lib/realtime";
import { useStore } from "@/lib/store";
import { money } from "@/lib/types";

export const Route = createFileRoute("/order-status/$id")({
  head: () => ({
    meta: [
      { title: "Order status — Ember & Oak" },
      { name: "description", content: "Track your order live from the kitchen." },
      { property: "og:title", content: "Order status — Ember & Oak" },
      { property: "og:description", content: "Track your order live from the kitchen." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderStatus,
});

const STEPS = [
  { key: "received", label: "Received", icon: Bell },
  { key: "preparing", label: "Fired in Kitchen", icon: Flame },
  { key: "completed", label: "Ready to Serve", icon: ChefHat },
] as const;

function OrderStatus() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { activeOrderId, setActiveOrderId } = useStore();
  const { data, isLoading } = useQuery(orderQuery(id));

  useEffect(() => {
    if (data?.order && activeOrderId !== id) setActiveOrderId(id);
  }, [data?.order, id, activeOrderId, setActiveOrderId]);

  useRealtime(`order-${id}`, ["orders", "order_items"], () => qc.invalidateQueries({ queryKey: ["order", id] }));

  if (isLoading) return <CustomerShell><div className="h-96 animate-pulse rounded-3xl bg-secondary" /></CustomerShell>;
  if (!data?.order) return <CustomerShell><p className="py-20 text-center text-muted-foreground">We couldn't find that order.</p></CustomerShell>;

  const { order, items } = data;
  const cancelled = order.status === "cancelled";
  const stepIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <CustomerShell>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-3xl glass-card p-6">
            <p className="text-sm text-muted-foreground">Order <span className="font-mono font-bold text-foreground">#{order.short_id}</span> · Table {order.table_number}</p>
            <h1 className="mt-1 text-3xl font-bold">{cancelled ? "Order cancelled" : order.status === "completed" ? "Your food is on its way!" : "We're on it."}</h1>
            {cancelled ? (
              <div className="mt-6 flex items-center gap-3 text-destructive"><XCircle /> Please speak to your server.</div>
            ) : (
              <ol className="mt-8 grid grid-cols-3 gap-2">
                {STEPS.map((s, i) => {
                  const done = i <= stepIdx;
                  const current = i === stepIdx;
                  return (
                    <li key={s.key} className="relative flex flex-col items-center text-center">
                      {i > 0 && <div className="absolute right-1/2 top-6 -z-0 h-1 w-full rounded bg-muted"><motion.div className="h-full rounded bg-primary" initial={{ width: 0 }} animate={{ width: done ? "100%" : "0%" }} transition={{ duration: 0.6 }} /></div>}
                      <motion.div animate={current ? { scale: [1, 1.1, 1] } : {}} transition={{ duration: 1.6, repeat: Infinity }}
                        className={`relative z-10 grid h-12 w-12 place-items-center rounded-full border-2 ${done ? "border-primary bg-primary text-primary-foreground glow-primary" : "border-border bg-card text-muted-foreground"}`}>
                        {done && !current ? <Check className="h-5 w-5" /> : <s.icon className="h-5 w-5" />}
                      </motion.div>
                      <span className={`mt-2 text-xs font-bold sm:text-sm ${done ? "text-foreground" : "text-muted-foreground"}`}>{s.label}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {!cancelled && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="relative overflow-hidden rounded-3xl border border-accent/40 bg-gradient-to-br from-accent/20 via-card to-primary/15 p-6 glow-accent">
              <motion.div className="absolute -right-6 -top-6 text-accent/20" animate={{ rotate: [0, 12, 0] }} transition={{ duration: 4, repeat: Infinity }}><Gift className="h-32 w-32" /></motion.div>
              <p className="relative text-xs font-extrabold uppercase tracking-widest text-accent">Wait &amp; Win</p>
              <p className="relative mt-2 text-xl font-bold leading-snug">Your food is being freshly prepared! Jump into the Table Lounge to win free drinks or unlock our Secret VIP Menu while you wait.</p>
              <Link to="/games" search={{ order: order.id }}>
                <motion.span whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.03 }} className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-extrabold text-accent-foreground">
                  <Gamepad2 className="h-5 w-5" /> Enter the Lounge
                </motion.span>
              </Link>
            </motion.div>
          )}
        </div>

        <div className="h-fit rounded-3xl glass-card p-6">
          <h2 className="text-xl font-bold">Your ticket</h2>
          <ul className="mt-4 divide-y divide-border">
            {items.map((it) => (
              <li key={it.id} className="flex justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{it.quantity} × {it.item_name}</p>
                  {it.customization_note && <p className="text-xs text-muted-foreground">{it.customization_note}</p>}
                  {it.is_reward_item && <span className="mt-1 inline-block rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-bold text-accent">Game reward</span>}
                </div>
                <span className="font-mono text-sm">{it.is_reward_item ? "FREE" : money(Number(it.unit_price) * it.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-border pt-3 font-bold">
            <span>Total</span><span className="font-mono">{money(order.total_amount)}</span>
          </div>
        </div>
      </div>
    </CustomerShell>
  );
}
