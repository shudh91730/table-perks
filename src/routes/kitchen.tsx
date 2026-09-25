import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ChefHat, Clock, Flame, Gift, Volume2, VolumeX, ArrowRight, CheckCheck, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtime } from "@/lib/realtime";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";

export const Route = createFileRoute("/kitchen")({
  head: () => ({
    meta: [
      { title: "Kitchen Display — Ember & Oak" },
      { name: "description", content: "Live kitchen ticket board for the Ember & Oak line." },
      { property: "og:title", content: "Kitchen Display — Ember & Oak" },
      { property: "og:description", content: "Live kitchen ticket board." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Kitchen,
});

type Ticket = Order & { items: OrderItem[] };

const kitchenQuery = {
  queryKey: ["kitchen"],
  queryFn: async (): Promise<Ticket[]> => {
    const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    const { data: orders, error } = await supabase.from("orders").select("*").in("status", ["received", "preparing", "completed"]).gte("created_at", since).order("created_at");
    if (error) throw error;
    if (!orders.length) return [];
    const { data: items, error: e2 } = await supabase.from("order_items").select("*").in("order_id", orders.map((o) => o.id)).order("created_at");
    if (e2) throw e2;
    return orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));
  },
};

function useChime() {
  const ctx = useRef<AudioContext | null>(null);
  const [on, setOn] = useState(false);
  const unlock = () => {
    ctx.current = ctx.current ?? new AudioContext();
    void ctx.current.resume();
    setOn(true);
  };
  const play = useCallback(() => {
    const c = ctx.current;
    if (!c || !on) return;
    [880, 1318].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.55);
    });
  }, [on]);
  return { on, unlock, stop: () => setOn(false), play };
}

const COLS: { status: OrderStatus; title: string; next?: OrderStatus; action: string; tone: string }[] = [
  { status: "received", title: "New Orders", next: "preparing", action: "Start Cooking", tone: "bg-primary text-primary-foreground" },
  { status: "preparing", title: "Cooking", next: "completed", action: "Mark Ready", tone: "bg-accent text-accent-foreground" },
  { status: "completed", title: "Ready for Server", action: "Served", tone: "bg-secondary text-foreground" },
];

function Kitchen() {
  const qc = useQueryClient();
  const { data = [] } = useQuery(kitchenQuery);
  const chime = useChime();
  const [now, setNow] = useState(Date.now());
  const [served, setServed] = useState<string[]>([]);

  useEffect(() => {
    setServed(JSON.parse(localStorage.getItem("kds_served") ?? "[]") as string[]);
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  useRealtime("kitchen", ["orders", "order_items"], (p) => {
    if (p.eventType === "INSERT" && (p.table === "orders" || (p.table === "order_items" && p.new["is_reward_item"] === true))) chime.play();
    void qc.invalidateQueries({ queryKey: ["kitchen"] });
  });

  const tickets = useMemo(() => data.filter((t) => !served.includes(t.id)), [data, served]);

  async function advance(t: Ticket, next?: OrderStatus) {
    if (!next) {
      const s = [...served, t.id].slice(-200);
      setServed(s);
      localStorage.setItem("kds_served", JSON.stringify(s));
      return;
    }
    qc.setQueryData<Ticket[]>(["kitchen"], (old) => old?.map((o) => (o.id === t.id ? { ...o, status: next } : o)));
    await supabase.from("orders").update({ status: next }).eq("id", t.id);
  }

  async function cancel(t: Ticket) {
    qc.setQueryData<Ticket[]>(["kitchen"], (old) => old?.filter((o) => o.id !== t.id));
    await supabase.from("orders").update({ status: "cancelled" }).eq("id", t.id);
  }

  async function toggleItem(i: OrderItem) {
    qc.setQueryData<Ticket[]>(["kitchen"], (old) => old?.map((o) => ({ ...o, items: o.items.map((x) => (x.id === i.id ? { ...x, is_done: !x.is_done } : x)) })));
    await supabase.from("order_items").update({ is_done: !i.is_done }).eq("id", i.id);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background px-5 py-4">
        <ChefHat className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold">Kitchen Display</h1>
        <span className="hidden rounded-full bg-secondary px-3 py-1 font-mono text-sm sm:inline">{tickets.filter((t) => t.status !== "completed").length} active</span>
        <motion.button whileTap={{ scale: 0.95 }} onClick={chime.on ? chime.stop : chime.unlock}
          className={`ml-auto flex items-center gap-2 rounded-full px-5 py-2.5 font-extrabold ${chime.on ? "bg-success text-success-foreground" : "bg-primary text-primary-foreground glow-primary"}`}>
          {chime.on ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          {chime.on ? "Shift live · sound on" : "Start Shift"}
        </motion.button>
      </header>

      <div className="grid gap-4 p-4 md:grid-cols-3">
        {COLS.map((col) => {
          const list = tickets.filter((t) => t.status === col.status);
          return (
            <section key={col.status} className="flex min-h-[70vh] flex-col rounded-3xl border border-border bg-card/50 p-3">
              <div className="mb-3 flex items-center justify-between px-2">
                <h2 className="text-lg font-bold uppercase tracking-wide">{col.title}</h2>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-sm font-bold">{list.length}</span>
              </div>
              <div className="flex flex-col gap-3">
                <AnimatePresence>
                  {list.map((t) => {
                    const mins = Math.floor((now - new Date(t.created_at).getTime()) / 60000);
                    const late = mins >= 15 && t.status !== "completed";
                    const hasReward = t.items.some((i) => i.is_reward_item && !i.is_done);
                    return (
                      <motion.article key={t.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 40 }}
                        className={`rounded-2xl border-2 bg-card p-4 ${late ? "animate-pulse border-destructive" : hasReward ? "border-accent" : "border-border"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-3xl font-black leading-none">TABLE {t.table_number}</p>
                            <p className="mt-1 font-mono text-xs text-muted-foreground">#{t.short_id}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-sm font-bold ${late ? "bg-destructive text-destructive-foreground" : "bg-secondary"}`}>
                              <Clock className="h-3.5 w-3.5" /> {mins}m
                            </span>
                            {t.status === "received" && (
                              <button onClick={() => cancel(t)} className="rounded-full p-1 text-muted-foreground hover:text-destructive" aria-label="Cancel order"><X className="h-4 w-4" /></button>
                            )}
                          </div>
                        </div>
                        {hasReward && (
                          <motion.p animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 1, repeat: Infinity }} className="mt-3 flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-extrabold uppercase text-accent-foreground">
                            <Gift className="h-4 w-4" /> Game reward — prioritize!
                          </motion.p>
                        )}
                        <ul className="mt-3 space-y-1.5">
                          {t.items.map((i) => (
                            <li key={i.id}>
                              <button onClick={() => toggleItem(i)} className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-secondary ${i.is_done ? "opacity-40" : ""}`}>
                                <span className="font-mono text-lg font-bold">{i.quantity}×</span>
                                <span className="flex-1">
                                  <span className={`text-base font-semibold ${i.is_done ? "line-through" : ""}`}>{i.item_name}</span>
                                  {i.is_reward_item && <span className="ml-2 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">Reward</span>}
                                  {i.customization_note && <span className="block text-sm text-primary">↳ {i.customization_note}</span>}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                        <motion.button whileTap={{ scale: 0.95 }} onClick={() => advance(t, col.next)} className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-extrabold ${col.tone}`}>
                          {col.next === "preparing" ? <Flame className="h-5 w-5" /> : col.next ? <ArrowRight className="h-5 w-5" /> : <CheckCheck className="h-5 w-5" />}
                          {col.action}
                        </motion.button>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
                {list.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nothing here.</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
