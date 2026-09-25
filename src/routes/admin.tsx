import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import { Crown, Download, KeyRound, Loader2, LogOut, Printer, QrCode, Receipt, Gift, DollarSign, ChefHat } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { menuQuery } from "@/lib/queries";
import { useRealtime } from "@/lib/realtime";
import { updateMenuItem, verifyPin } from "@/lib/admin.functions";
import { money, type MenuItem } from "@/lib/types";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Ember & Oak" },
      { name: "description", content: "Menu stock, secret menu and table QR codes for Ember & Oak." },
      { property: "og:title", content: "Admin — Ember & Oak" },
      { property: "og:description", content: "Restaurant admin controls." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const [pin, setPin] = useState<string | null>(null);
  useEffect(() => setPin(sessionStorage.getItem("admin_pin")), []);
  if (!pin) return <PinGate onOk={(p) => { sessionStorage.setItem("admin_pin", p); setPin(p); }} />;
  return <Dashboard pin={pin} onLogout={() => { sessionStorage.removeItem("admin_pin"); setPin(null); }} />;
}

function PinGate({ onOk }: { onOk: (p: string) => void }) {
  const verify = useServerFn(verifyPin);
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await verify({ data: { pin: val } }).catch(() => ({ ok: false }));
    setBusy(false);
    if (r.ok) onOk(val);
    else { setErr(true); setVal(""); }
  }
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <motion.form onSubmit={submit} animate={err ? { x: [0, -10, 10, -6, 6, 0] } : {}} onAnimationComplete={() => setErr(false)}
        className="w-full max-w-xs space-y-5 rounded-3xl glass-card p-8 text-center">
        <KeyRound className="mx-auto h-10 w-10 text-primary" />
        <h1 className="text-2xl font-bold">Manager access</h1>
        <input autoFocus inputMode="numeric" type="password" maxLength={8} value={val} onChange={(e) => setVal(e.target.value.replace(/\D/g, ""))}
          className="w-full rounded-xl border border-input bg-background py-3 text-center font-mono text-3xl tracking-[0.5em] outline-none focus:border-primary" placeholder="••••" />
        <motion.button whileTap={{ scale: 0.95 }} disabled={busy || val.length < 4} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-40">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Unlock
        </motion.button>
      </motion.form>
    </div>
  );
}

function Dashboard({ pin, onLogout }: { pin: string; onLogout: () => void }) {
  return (
    <div className="min-h-screen">
      <header className="no-print glass sticky top-0 z-20 border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          <h1 className="text-2xl font-bold">Admin</h1>
          <Link to="/kitchen" className="ml-auto flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-bold"><ChefHat className="h-4 w-4" /> Kitchen</Link>
          <button onClick={onLogout} className="flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-bold"><LogOut className="h-4 w-4" /> Lock</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div className="no-print"><Revenue /></div>
        <div className="no-print"><StockSwitcher pin={pin} /></div>
        <QrStudio />
      </main>
    </div>
  );
}

function Revenue() {
  const { data } = useQuery({
    queryKey: ["revenue"],
    refetchInterval: 30000,
    queryFn: async () => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const since = start.toISOString();
      const [o, v, r] = await Promise.all([
        supabase.from("orders").select("total_amount,status").gte("created_at", since),
        supabase.from("game_vouchers").select("id", { count: "exact", head: true }).gte("created_at", since),
        supabase.from("order_items").select("id", { count: "exact", head: true }).eq("is_reward_item", true).gte("created_at", since),
      ]);
      const live = (o.data ?? []).filter((x) => x.status !== "cancelled");
      return { orders: live.length, gross: live.reduce((s, x) => s + Number(x.total_amount), 0), vouchers: v.count ?? 0, rewards: r.count ?? 0 };
    },
  });
  const stats = [
    { label: "Orders today", value: data?.orders ?? "—", icon: Receipt },
    { label: "Gross sales", value: data ? money(data.gross) : "—", icon: DollarSign },
    { label: "Game rewards issued", value: data?.vouchers ?? "—", icon: Gift },
    { label: "Reward items served", value: data?.rewards ?? "—", icon: Crown },
  ];
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">Revenue snapshot</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl glass-card p-5">
            <s.icon className="h-5 w-5 text-primary" />
            <p className="mt-3 font-mono text-3xl font-bold">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StockSwitcher({ pin }: { pin: string }) {
  const qc = useQueryClient();
  const update = useServerFn(updateMenuItem);
  const { data } = useQuery(menuQuery);
  useRealtime("admin-menu", ["menu_items"], () => qc.invalidateQueries({ queryKey: ["menu"] }));

  async function patch(item: MenuItem, p: { is_available?: boolean; is_secret_menu?: boolean }) {
    qc.setQueryData(menuQuery.queryKey, (old) => old && { ...old, items: old.items.map((i) => (i.id === item.id ? { ...i, ...p } : i)) });
    try {
      await update({ data: { pin, id: item.id, ...p } });
    } catch {
      toast.error("Update failed");
      void qc.invalidateQueries({ queryKey: ["menu"] });
    }
  }

  const catName = (id: string | null) => data?.categories.find((c) => c.id === id)?.name ?? "—";

  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">Live stock &amp; secret menu</h2>
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="grid grid-cols-[1fr_auto_auto] gap-4 bg-secondary px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <span>Dish</span><span className="w-20 text-center">In stock</span><span className="w-20 text-center">Secret VIP</span>
        </div>
        {data?.items.map((i) => (
          <div key={i.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-t border-border px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {i.image_url && <img src={i.image_url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0">
                <p className="truncate font-semibold">{i.name}</p>
                <p className="text-xs text-muted-foreground">{catName(i.category_id)} · {money(i.price)}</p>
              </div>
            </div>
            <div className="flex w-20 justify-center"><Switch checked={i.is_available} onCheckedChange={(v) => patch(i, { is_available: v })} /></div>
            <div className="flex w-20 justify-center"><Switch checked={i.is_secret_menu} onCheckedChange={(v) => patch(i, { is_secret_menu: v })} /></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function QrStudio() {
  const [range, setRange] = useState("1-10");
  const [codes, setCodes] = useState<{ table: number; url: string; data: string }[]>([]);

  const tables = useMemo(() => {
    const out = new Set<number>();
    for (const part of range.split(",")) {
      const [a, b] = part.split("-").map((x) => parseInt(x.trim(), 10));
      if (!a) continue;
      for (let t = a; t <= (b || a); t++) if (t >= 1 && t <= 30) out.add(t);
    }
    return [...out].sort((x, y) => x - y);
  }, [range]);

  useEffect(() => {
    let alive = true;
    const origin = window.location.origin;
    void Promise.all(
      tables.map(async (t) => {
        const url = `${origin}/menu?table=${t}`;
        const data = await QRCode.toDataURL(url, { width: 1024, margin: 1, errorCorrectionLevel: "H" });
        return { table: t, url, data };
      }),
    ).then((r) => alive && setCodes(r));
    return () => { alive = false; };
  }, [tables]);

  return (
    <section>
      <div className="no-print mb-4 flex flex-wrap items-end gap-3">
        <h2 className="mr-auto flex items-center gap-2 text-xl font-bold"><QrCode className="h-5 w-5 text-primary" /> QR Code Studio</h2>
        <label className="text-sm">
          <span className="mb-1 block text-muted-foreground">Tables (1–30), e.g. 1-10, 14</span>
          <input value={range} onChange={(e) => setRange(e.target.value)} className="w-56 rounded-xl border border-input bg-background px-3 py-2 font-mono outline-none focus:border-primary" />
        </label>
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground">
          <Printer className="h-4 w-4" /> Print all
        </motion.button>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 print:grid-cols-3">
        {codes.map((c) => (
          <div key={c.table} className="flex break-inside-avoid flex-col items-center gap-2 rounded-2xl border border-border bg-foreground p-4 text-background print:border-2">
            <p className="font-display text-sm font-bold uppercase tracking-widest">Ember &amp; Oak</p>
            <img src={c.data} alt={`QR code for table ${c.table}`} className="w-full" />
            <p className="font-mono text-2xl font-black">TABLE {String(c.table).padStart(2, "0")}</p>
            <p className="text-[10px] uppercase tracking-wider opacity-70">Scan to order &amp; play</p>
            <a href={c.data} download={`table-${c.table}-qr.png`} className="no-print mt-1 flex items-center gap-1 rounded-full bg-background px-3 py-1 text-xs font-bold text-foreground">
              <Download className="h-3 w-3" /> PNG
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
