import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Send, X, ShoppingBag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useStore } from "@/lib/store";
import { money } from "@/lib/types";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateQty, clearCart, table, setActiveOrderId } = useStore();
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();
  const subtotal = cart.reduce((s, l) => s + l.price * l.quantity, 0);

  async function send() {
    if (!table) {
      toast.error("Scan your table's QR code first so we know where to bring your food.");
      return;
    }
    setSending(true);
    const { data: order, error } = await supabase
      .from("orders")
      .insert({ table_number: table, total_amount: Number(subtotal.toFixed(2)) })
      .select()
      .single();
    if (error || !order) {
      setSending(false);
      toast.error("Couldn't send your order. Please try again.");
      return;
    }
    const { error: itemErr } = await supabase.from("order_items").insert(
      cart.map((l) => ({
        order_id: order.id,
        menu_item_id: l.itemId,
        item_name: l.name,
        quantity: l.quantity,
        unit_price: l.price,
        customization_note: l.note || null,
      })),
    );
    setSending(false);
    if (itemErr) {
      toast.error("Order created but items failed. Please call your server.");
      return;
    }
    clearCart();
    setCartOpen(false);
    setActiveOrderId(order.id);
    navigate({ to: "/order-status/$id", params: { id: order.id } });
  }

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-background/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
          />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-card"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div className="flex items-center justify-between border-b border-border p-5">
              <h2 className="text-2xl font-bold">Your order</h2>
              <button onClick={() => setCartOpen(false)} className="rounded-full p-2 hover:bg-secondary" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cart.length === 0 && (
                <div className="grid place-items-center gap-3 py-20 text-center text-muted-foreground">
                  <ShoppingBag className="h-10 w-10" />
                  <p>Your cart is empty. Add something delicious.</p>
                </div>
              )}
              {cart.map((l) => (
                <motion.div layout key={l.key} className="flex gap-3 rounded-2xl border border-border bg-secondary/40 p-3">
                  {l.image && <img src={l.image} alt={l.name} className="h-16 w-16 rounded-xl object-cover" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="truncate font-semibold">{l.name}</p>
                      <p className="font-mono text-sm">{money(l.price * l.quantity)}</p>
                    </div>
                    {l.note && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">“{l.note}”</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <motion.button whileTap={{ scale: 0.9 }} onClick={() => updateQty(l.key, l.quantity - 1)} className="grid h-7 w-7 place-items-center rounded-full bg-muted">
                        <Minus className="h-3.5 w-3.5" />
                      </motion.button>
                      <span className="w-6 text-center font-mono text-sm">{l.quantity}</span>
                      <motion.button whileTap={{ scale: 0.9 }} onClick={() => updateQty(l.key, l.quantity + 1)} className="grid h-7 w-7 place-items-center rounded-full bg-muted">
                        <Plus className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="space-y-4 border-t border-border p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono text-2xl font-bold">{money(subtotal)}</span>
              </div>
              <motion.button
                whileTap={{ scale: 0.95 }}
                disabled={cart.length === 0 || sending}
                onClick={send}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-extrabold text-primary-foreground glow-primary transition-opacity disabled:opacity-40"
              >
                {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                Send Order to Kitchen
              </motion.button>
              {!table && <p className="text-center text-xs text-destructive">No table detected — open the menu from your table's QR code.</p>}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
