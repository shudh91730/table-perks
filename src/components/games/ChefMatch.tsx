import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Beef, Cherry, ChefHat, Crown, Fish, Pizza, Brain, Lock } from "lucide-react";
import { gameKey, useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";

const ICONS = [Pizza, Fish, Beef, Cherry];
const LIMIT = 25;

interface Card { id: number; icon: number; free?: boolean }

function deck(): Card[] {
  const pairs: Card[] = [...ICONS.keys(), ...ICONS.keys()].sort(() => Math.random() - 0.5).map((icon, i) => ({ id: i, icon }));
  pairs.splice(4, 0, { id: 99, icon: -1, free: true });
  return pairs;
}

type Status = "idle" | "playing" | "won" | "lost";

export function ChefMatch({ order }: { order: Order }) {
  const key = gameKey("match", order.id);
  const { unlockVip } = useStore();
  const [cards, setCards] = useState<Card[]>(() => deck());
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [left, setLeft] = useState(LIMIT);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(key) as Status | null;
    if (saved === "won" || saved === "lost") setStatus(saved);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [key]);

  const finish = (s: "won" | "lost") => {
    if (timer.current) clearInterval(timer.current);
    setStatus(s);
    localStorage.setItem(key, s);
    void supabase.from("orders").update({ game_played: true }).eq("id", order.id);
    if (s === "won") {
      unlockVip();
      confetti({ particleCount: 200, spread: 110, origin: { y: 0.55 }, colors: ["#34d399", "#fbbf24", "#ffffff"] });
    }
  };

  function begin() {
    setCards(deck());
    setOpen([]);
    setMatched([]);
    setLeft(LIMIT);
    setStatus("playing");
    timer.current = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) { finish("lost"); return 0; }
        return l - 1;
      });
    }, 1000);
  }

  function flip(c: Card) {
    if (status !== "playing" || c.free || open.includes(c.id) || matched.includes(c.id) || open.length === 2) return;
    const next = [...open, c.id];
    setOpen(next);
    if (next.length === 2) {
      const a = cards.find((x) => x.id === next[0]);
      const b = cards.find((x) => x.id === next[1]);
      if (!a || !b) return;
      if (a.icon === b.icon) {
        const m = [...matched, a.id, b.id];
        setTimeout(() => {
          setMatched(m);
          setOpen([]);
          if (m.length === 8) finish("won");
        }, 350);
      } else {
        setTimeout(() => setOpen([]), 750);
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 rounded-3xl glass-card p-6 sm:p-8">
      <div className="text-center">
        <p className="flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-widest text-accent"><Brain className="h-4 w-4" /> Game 2</p>
        <h2 className="mt-1 text-3xl font-bold">Secret Chef's Match</h2>
        <p className="mt-1 text-sm text-muted-foreground">Match all 4 pairs in {LIMIT}s to unlock the hidden VIP menu.</p>
      </div>

      <div className="flex w-full items-center justify-between">
        <span className="text-sm text-muted-foreground">Pairs {matched.length / 2}/4</span>
        <span className={`font-mono text-2xl font-bold ${left <= 5 && status === "playing" ? "text-destructive" : ""}`}>{left}s</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full bg-accent" animate={{ width: `${(left / LIMIT) * 100}%` }} transition={{ ease: "linear", duration: 0.9 }} />
      </div>

      <div className="grid w-full max-w-sm grid-cols-3 gap-3">
        {cards.map((c) => {
          const up = c.free || open.includes(c.id) || matched.includes(c.id) || status === "won";
          const Icon = c.free ? ChefHat : (ICONS[c.icon] ?? ChefHat);
          return (
            <motion.button key={c.id} onClick={() => flip(c)} whileTap={{ scale: 0.93 }} disabled={status !== "playing"}
              className="relative aspect-square [perspective:600px]" aria-label="Card">
              <motion.div className="absolute inset-0 [transform-style:preserve-3d]" animate={{ rotateY: up ? 180 : 0 }} transition={{ duration: 0.4 }}>
                <div className="absolute inset-0 grid place-items-center rounded-2xl border border-border bg-secondary [backface-visibility:hidden]">
                  <Crown className="h-6 w-6 text-muted-foreground/40" />
                </div>
                <div className={`absolute inset-0 grid place-items-center rounded-2xl border [backface-visibility:hidden] [transform:rotateY(180deg)] ${
                  c.free ? "border-primary bg-primary/15 text-primary" : matched.includes(c.id) ? "border-accent bg-accent/20 text-accent" : "border-border bg-card text-foreground"}`}>
                  <Icon className="h-9 w-9" />
                </div>
              </motion.div>
            </motion.button>
          );
        })}
      </div>

      {status === "idle" && (
        <motion.button whileTap={{ scale: 0.95 }} onClick={begin} className="w-full max-w-xs rounded-full bg-accent py-4 text-lg font-extrabold text-accent-foreground glow-accent">Start matching</motion.button>
      )}
      {status === "won" && (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full rounded-2xl border border-accent bg-accent/10 p-5 text-center">
          <Crown className="mx-auto h-10 w-10 text-accent" />
          <p className="mt-2 text-xl font-bold">Welcome to the VIP table.</p>
          <p className="text-sm text-muted-foreground">The Chef's Secret Menu is now unlocked — limited batches only.</p>
          <Link to="/menu" search={{ vip: true }}>
            <motion.span whileTap={{ scale: 0.95 }} className="mt-4 inline-flex rounded-full bg-accent px-6 py-3 font-extrabold text-accent-foreground">Open Secret Menu</motion.span>
          </Link>
        </motion.div>
      )}
      {status === "lost" && (
        <div className="w-full rounded-2xl border border-border bg-secondary/50 p-5 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 font-semibold">Time's up! The secret menu stays locked this round — thanks for playing.</p>
        </div>
      )}
    </div>
  );
}
