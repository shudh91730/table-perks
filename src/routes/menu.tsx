import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, ChefHat, Crown, Leaf, Sparkles, Star } from "lucide-react";
import { z } from "zod";
import { CustomerShell } from "@/components/customer/CustomerShell";
import { DishCard } from "@/components/customer/DishCard";
import { AddToCartModal } from "@/components/customer/AddToCartModal";
import { menuQuery } from "@/lib/queries";
import { useRealtime } from "@/lib/realtime";
import { useStore } from "@/lib/store";
import { money, type MenuItem } from "@/lib/types";

export const Route = createFileRoute("/menu")({
  validateSearch: (s) => z.object({ table: z.coerce.number().int().min(1).max(99).optional().catch(undefined), vip: z.coerce.boolean().optional().catch(undefined) }).parse(s),
  head: () => ({
    meta: [
      { title: "Menu — Ember & Oak" },
      { name: "description", content: "Browse our wood-fired menu and order straight from your table." },
      { property: "og:title", content: "Menu — Ember & Oak" },
      { property: "og:description", content: "Browse our wood-fired menu and order straight from your table." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  const { table: tableParam, vip } = Route.useSearch();
  const { setTable, vipUnlocked } = useStore();
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery(menuQuery);
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [vegOnly, setVegOnly] = useState(false);
  const [sort, setSort] = useState<"popular" | "priceAsc" | "priceDesc" | "rating">("popular");

  useEffect(() => {
    if (tableParam) setTable(tableParam);
  }, [tableParam, setTable]);

  useRealtime("menu", ["menu_items"], () => qc.invalidateQueries({ queryKey: ["menu"] }));

  const sections = useMemo(() => {
    if (!data) return [];
    const applyFilters = (list: MenuItem[]) => {
      let out = vegOnly ? list.filter((i) => i.is_veg) : list;
      if (sort === "priceAsc") out = [...out].sort((a, b) => Number(a.price) - Number(b.price));
      else if (sort === "priceDesc") out = [...out].sort((a, b) => Number(b.price) - Number(a.price));
      else if (sort === "rating") out = [...out].sort((a, b) => Number(b.rating) - Number(a.rating));
      return out;
    };
    const regular = data.items.filter((i) => !i.is_secret_menu);
    const out = data.categories
      .map((c) => ({ id: c.id, name: c.name, items: applyFilters(regular.filter((i) => i.category_id === c.id)), vip: false }))
      .filter((s) => s.items.length > 0);
    if (vipUnlocked) {
      const secret = data.items.filter((i) => i.is_secret_menu);
      if (secret.length) out.unshift({ id: "vip", name: "Chef's Secret", items: applyFilters(secret), vip: true });
    }
    return out;
  }, [data, vipUnlocked, vegOnly, sort]);

  useEffect(() => {
    if (vip && vipUnlocked) setTimeout(() => document.getElementById("sec-vip")?.scrollIntoView({ behavior: "smooth" }), 300);
  }, [vip, vipUnlocked, sections.length]);

  const specials = useMemo(() => (data ? data.items.filter((i) => !i.is_secret_menu && i.is_available && Number(i.price) >= 18).slice(0, 4) : []), [data]);

  function jump(id: string) {
    setActiveCat(id);
    const el = document.getElementById(`sec-${id}`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: "smooth" });
  }

  return (
    <CustomerShell>
      <Hero specials={specials} onPick={setSelected} />

      <div className="glass sticky top-16 z-30 -mx-4 mt-8 border-b border-border px-4 py-3">
        <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto">
          {sections.map((s) => (
            <motion.button whileTap={{ scale: 0.95 }} key={s.id} onClick={() => jump(s.id)}
              className={`flex shrink-0 snap-start items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                s.vip ? "bg-accent text-accent-foreground glow-accent" : activeCat === s.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}>
              {s.vip && <Crown className="h-4 w-4" />} {s.name}
            </motion.button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setVegOnly((v) => !v)}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
            vegOnly ? "bg-veg text-background" : "bg-secondary text-muted-foreground hover:text-foreground"
          }`}>
          <Leaf className="h-4 w-4" /> Veg only
        </motion.button>
        {([
          { id: "popular", label: "Popular", icon: Sparkles },
          { id: "rating", label: "Top rated", icon: Star },
          { id: "priceAsc", label: "Price: low to high", icon: ArrowUpNarrowWide },
          { id: "priceDesc", label: "Price: high to low", icon: ArrowDownWideNarrow },
        ] as const).map((o) => (
          <motion.button whileTap={{ scale: 0.95 }} key={o.id} onClick={() => setSort(o.id)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              sort === o.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}>
            <o.icon className="h-4 w-4" /> {o.label}
          </motion.button>
        ))}
      </div>

      {isLoading && <div className="grid gap-5 pt-8 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-3xl bg-secondary" />)}</div>}
      {error && <p className="pt-10 text-center text-destructive">We couldn't load the menu. Please refresh.</p>}

      {sections.map((s) => (
        <section key={s.id} id={`sec-${s.id}`} className="pt-10">
          <div className="mb-5 flex items-end gap-3">
            {s.vip ? <Crown className="h-7 w-7 text-accent" /> : null}
            <h2 className={`text-3xl font-bold ${s.vip ? "text-accent" : ""}`}>{s.name}</h2>
            {s.vip && <span className="mb-1 text-sm text-muted-foreground">Unlocked for your table only</span>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {s.items.map((i) => <DishCard key={i.id} item={i} onAdd={setSelected} vip={s.vip} />)}
          </div>
        </section>
      ))}

      <AddToCartModal item={selected} onClose={() => setSelected(null)} />
    </CustomerShell>
  );
}

function Hero({ specials, onPick }: { specials: MenuItem[]; onPick: (i: MenuItem) => void }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (specials.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % specials.length), 5000);
    return () => clearInterval(t);
  }, [specials.length]);
  const item = specials[idx];

  return (
    <div className="relative h-[340px] overflow-hidden rounded-[2rem] border border-border bg-card sm:h-[400px]">
      <AnimatePresence mode="popLayout">
        {item && (
          <motion.div key={item.id} className="absolute inset-0" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
            {item.image_url && <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="relative flex h-full max-w-lg flex-col justify-end gap-3 p-6 sm:p-10">
        <motion.span animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity }}
          className="flex w-fit items-center gap-1.5 rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
          <ChefHat className="h-3.5 w-3.5" /> Today's chef special
        </motion.span>
        <AnimatePresence mode="wait">
          {item ? (
            <motion.div key={item.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }}>
              <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{item.name}</h1>
              <p className="mt-2 text-muted-foreground">{item.description}</p>
              <motion.button whileTap={{ scale: 0.95 }} onClick={() => onPick(item)} className="mt-4 flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-extrabold text-primary-foreground glow-primary">
                <Sparkles className="h-4 w-4" /> Try it · {money(item.price)}
              </motion.button>
            </motion.div>
          ) : (
            <h1 className="text-4xl font-bold sm:text-5xl">Wood-fired, made to order.</h1>
          )}
        </AnimatePresence>
        <div className="flex gap-1.5 pt-2">
          {specials.map((s, i) => (
            <button key={s.id} onClick={() => setIdx(i)} aria-label={`Show ${s.name}`} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-8 bg-primary" : "w-3 bg-muted-foreground/40"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
