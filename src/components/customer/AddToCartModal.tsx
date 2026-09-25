import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import type { MenuItem } from "@/lib/types";
import { money } from "@/lib/types";
import { useStore } from "@/lib/store";
import { DietTag } from "./DishCard";

const SPICE = ["Mild", "Medium", "Hot", "Extra hot"];

export function AddToCartModal({ item, onClose }: { item: MenuItem | null; onClose: () => void }) {
  const { addLine } = useStore();
  const [qty, setQty] = useState(1);
  const [spice, setSpice] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    setQty(1);
    setSpice(null);
    setNote("");
  }, [item?.id]);

  function add() {
    if (!item) return;
    const fullNote = [spice, note.trim()].filter(Boolean).join(" · ").slice(0, 200);
    addLine({ itemId: item.id, name: item.name, price: Number(item.price), quantity: qty, note: fullNote, image: item.image_url });
    toast.success(`${qty} × ${item.name} added`);
    onClose();
  }

  return (
    <AnimatePresence>
      {item && (
        <motion.div className="fixed inset-0 z-50 grid place-items-end bg-background/70 backdrop-blur-sm sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="w-full max-w-lg overflow-hidden rounded-t-3xl border border-border bg-card sm:rounded-3xl"
          >
            <div className="relative h-48">
              {item.image_url && <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
              <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-background/70 p-2" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-5 p-6">
              <div>
                <div className="flex items-center gap-2"><DietTag veg={item.is_veg} /><h3 className="text-2xl font-bold">{item.name}</h3></div>
                <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Spice level</p>
                <div className="flex flex-wrap gap-2">
                  {SPICE.map((s) => (
                    <motion.button whileTap={{ scale: 0.95 }} key={s} onClick={() => setSpice(spice === s ? null : s)}
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${spice === s ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}>
                      {s}
                    </motion.button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Notes for the kitchen</p>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={150} rows={2} placeholder="No onions, sauce on the side…"
                  className="w-full resize-none rounded-xl border border-input bg-background p-3 text-sm outline-none focus:border-primary" />
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 rounded-full bg-secondary p-1">
                  <motion.button whileTap={{ scale: 0.9 }} onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-9 w-9 place-items-center rounded-full bg-muted"><Minus className="h-4 w-4" /></motion.button>
                  <span className="w-6 text-center font-mono font-bold">{qty}</span>
                  <motion.button whileTap={{ scale: 0.9 }} onClick={() => setQty(Math.min(20, qty + 1))} className="grid h-9 w-9 place-items-center rounded-full bg-muted"><Plus className="h-4 w-4" /></motion.button>
                </div>
                <motion.button whileTap={{ scale: 0.95 }} onClick={add} className="flex-1 rounded-full bg-primary py-3 font-extrabold text-primary-foreground glow-primary">
                  Add · {money(Number(item.price) * qty)}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
