import { motion } from "framer-motion";
import { Plus, Star } from "lucide-react";
import type { MenuItem } from "@/lib/types";
import { money } from "@/lib/types";

export function DietTag({ veg }: { veg: boolean }) {
  return veg ? (
    <span className="grid h-4 w-4 place-items-center rounded-[3px] border-2 border-veg" title="Vegetarian">
      <span className="h-1.5 w-1.5 rounded-full bg-veg" />
    </span>
  ) : (
    <span className="grid h-4 w-4 place-items-center rounded-[3px] border-2 border-nonveg" title="Non-vegetarian">
      <span className="h-0 w-0 border-x-[4px] border-b-[6px] border-x-transparent border-b-nonveg" />
    </span>
  );
}

export function DishCard({ item, onAdd, vip }: { item: MenuItem; onAdd: (i: MenuItem) => void; vip?: boolean }) {
  const soldOut = !item.is_available;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      whileHover={soldOut ? {} : { scale: 0.98 }}
      className={`group relative flex flex-col overflow-hidden rounded-3xl glass-card transition-shadow duration-300 ${
        soldOut ? "opacity-50" : vip ? "hover:glow-accent" : "hover:glow-primary"
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {item.image_url && (
          <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-destructive px-2.5 py-1 text-xs font-bold text-destructive-foreground">Sold out</span>
        )}
        {vip && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-extrabold uppercase text-accent-foreground">Limited batch</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start gap-2">
          <span className="mt-1.5"><DietTag veg={item.is_veg} /></span>
          <h3 className="flex-1 text-lg font-bold leading-snug">{item.name}</h3>
          <span className="mt-1 flex items-center gap-1 text-sm font-bold text-accent">
            <Star className="h-3.5 w-3.5 fill-accent" /> {Number(item.rating).toFixed(1)}
          </span>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-mono text-lg font-bold">{money(item.price)}</span>
          <motion.button
            whileTap={{ scale: 0.95 }}
            disabled={soldOut}
            onClick={() => onAdd(item)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold disabled:cursor-not-allowed ${
              vip ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
            }`}
          >
            <Plus className="h-4 w-4" /> {vip ? "Order Secret Special" : "Add"}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
