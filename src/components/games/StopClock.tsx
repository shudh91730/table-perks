import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { CupSoda, Timer, Trophy, Cookie, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { gameKey } from "@/lib/store";
import type { Order } from "@/lib/types";

type Result = { ms: number; outcome: "grand" | "near" | "miss"; code?: string; claimed?: boolean };

const fmt = (ms: number) => {
  const cs = Math.floor(ms / 10);
  const s = Math.floor(cs / 100);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(cs % 100).padStart(2, "0")}`;
};

const code = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

export function StopClock({ order }: { order: Order }) {
  const key = gameKey("clock", order.id);
  const [result, setResult] = useState<Result | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const start = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (raw) {
      const r = JSON.parse(raw) as Result;
      setResult(r);
      setElapsed(r.ms);
    }
    return () => cancelAnimationFrame(raf.current);
  }, [key]);

  const save = (r: Result) => {
    setResult(r);
    localStorage.setItem(key, JSON.stringify(r));
  };

  function tick() {
    setElapsed(performance.now() - start.current);
    raf.current = requestAnimationFrame(tick);
  }

  async function onStart() {
    start.current = performance.now();
    setRunning(true);
    raf.current = requestAnimationFrame(tick);
  }

  async function onStop() {
    cancelAnimationFrame(raf.current);
    const ms = performance.now() - start.current;
    setElapsed(ms);
    setRunning(false);
    const cs = Math.floor(ms / 10);
    const outcome: Result["outcome"] = cs === 1000 ? "grand" : ms >= 9950 && ms <= 10050 ? "near" : "miss";
    const r: Result = { ms, outcome };
    if (outcome === "grand") {
      r.code = code("MEAL");
      confetti({ particleCount: 220, spread: 100, origin: { y: 0.6 } });
      setTimeout(() => confetti({ particleCount: 150, angle: 60, spread: 70, origin: { x: 0 } }), 250);
      setTimeout(() => confetti({ particleCount: 150, angle: 120, spread: 70, origin: { x: 1 } }), 400);
      await supabase.from("game_vouchers").insert({ table_number: order.table_number, order_id: order.id, reward_type: "100% Off Meal (Up to $40)", voucher_code: r.code });
    } else if (outcome === "near") {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 }, colors: ["#34d399", "#fbbf24"] });
    }
    await supabase.from("orders").update({ game_played: true }).eq("id", order.id);
    save(r);
  }

  async function claimSoda() {
    if (!result) return;
    setClaiming(true);
    const { data: soda } = await supabase.from("menu_items").select("id,name").ilike("name", "%soda%").limit(1).maybeSingle();
    const { error } = await supabase.from("order_items").insert({
      order_id: order.id,
      menu_item_id: soda?.id ?? null,
      item_name: soda?.name ?? "Chilled Soda",
      quantity: 1,
      unit_price: 0,
      is_reward_item: true,
      customization_note: "Stop-Clock prize",
    });
    if (!error) {
      await supabase.from("game_vouchers").insert({ table_number: order.table_number, order_id: order.id, reward_type: "Free Chilled Beverage", voucher_code: code("SODA"), is_redeemed: false });
    }
    setClaiming(false);
    if (error) return toast.error("Couldn't add the drink. Please ask your server.");
    save({ ...result, claimed: true });
    toast.success("Your free soda is on the kitchen ticket!");
  }

  const done = !!result;
  const diff = (elapsed - 10000) / 1000;

  return (
    <div className="flex flex-col items-center gap-6 rounded-3xl glass-card p-6 sm:p-8">
      <div className="text-center">
        <p className="flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-widest text-primary"><Timer className="h-4 w-4" /> Game 1</p>
        <h2 className="mt-1 text-3xl font-bold">The 10.00-Second Stop-Clock</h2>
        <p className="mt-1 text-sm text-muted-foreground">Stop the clock at exactly <span className="font-mono text-foreground">00:10:00</span>. One shot.</p>
      </div>

      <motion.div animate={running ? { boxShadow: ["var(--glow-primary)", "0 0 0 0 transparent", "var(--glow-primary)"] } : {}} transition={{ duration: 1, repeat: Infinity }}
        className="w-full rounded-3xl border border-border bg-background px-4 py-8 text-center">
        <span className={`font-mono text-6xl font-bold tabular-nums tracking-tight sm:text-7xl ${result?.outcome === "grand" ? "text-primary" : result?.outcome === "near" ? "text-accent" : ""}`}>
          {running ? fmt(elapsed).slice(0, 3) + "??:??" : fmt(elapsed)}
        </span>
        {running && <p className="mt-2 text-xs text-muted-foreground">Timer hidden after 3s? No — trust your gut. Counting…</p>}
        {done && <p className="mt-2 font-mono text-sm text-muted-foreground">{diff >= 0 ? "+" : ""}{diff.toFixed(3)}s off</p>}
      </motion.div>

      {!done && (
        <motion.button whileTap={{ scale: 0.95 }} onClick={running ? onStop : onStart}
          className={`w-full max-w-xs rounded-full py-5 text-xl font-extrabold ${running ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground glow-primary"}`}>
          {running ? "STOP" : "START"}
        </motion.button>
      )}

      {result?.outcome === "grand" && (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full rounded-2xl border border-primary bg-primary/10 p-5 text-center">
          <Trophy className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-2 text-2xl font-bold">PERFECT 10.00! Grand prize!</p>
          <p className="text-muted-foreground">100% Off Meal (Up to $40)</p>
          <p className="mt-3 rounded-xl border border-dashed border-primary py-2 font-mono text-xl font-bold text-primary">{result.code}</p>
          <p className="mt-2 text-xs text-muted-foreground">Show this code to your server when paying.</p>
        </motion.div>
      )}
      {result?.outcome === "near" && (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full rounded-2xl border border-accent bg-accent/10 p-5 text-center">
          <CupSoda className="mx-auto h-10 w-10 text-accent" />
          <p className="mt-2 text-xl font-bold">So close! You won a Free Chilled Beverage!</p>
          {result.claimed ? (
            <p className="mt-3 flex items-center justify-center gap-2 font-bold text-accent"><Check className="h-5 w-5" /> Added to your kitchen ticket</p>
          ) : (
            <motion.button whileTap={{ scale: 0.95 }} onClick={claimSoda} disabled={claiming} className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-extrabold text-accent-foreground glow-accent">
              {claiming ? <Loader2 className="h-4 w-4 animate-spin" /> : <CupSoda className="h-4 w-4" />} Claim &amp; Add Soda to Kitchen Ticket
            </motion.button>
          )}
        </motion.div>
      )}
      {result?.outcome === "miss" && (
        <div className="w-full rounded-2xl border border-border bg-secondary/50 p-5 text-center">
          <Cookie className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-2 font-semibold">Great reflex! Show this screen to your server for our complimentary house fortune cookie.</p>
        </div>
      )}
    </div>
  );
}
