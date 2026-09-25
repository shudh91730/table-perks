import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartLine } from "./types";

interface StoreValue {
  table: number | null;
  setTable: (n: number) => void;
  cart: CartLine[];
  addLine: (l: Omit<CartLine, "key">) => void;
  updateQty: (key: string, qty: number) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  activeOrderId: string | null;
  setActiveOrderId: (id: string | null) => void;
  vipUnlocked: boolean;
  unlockVip: () => void;
}

const StoreCtx = createContext<StoreValue | null>(null);

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [table, setTableState] = useState<number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeOrderId, setActiveOrderIdState] = useState<string | null>(null);
  const [vipOrder, setVipOrder] = useState<string | null>(null);

  useEffect(() => {
    setTableState(read<number | null>("qr_table", null));
    setCart(read<CartLine[]>("qr_cart", []));
    setActiveOrderIdState(read<string | null>("qr_active_order", null));
    setVipOrder(read<string | null>("qr_vip_order", null));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("qr_cart", JSON.stringify(cart));
  }, [cart, hydrated]);

  const setTable = useCallback((n: number) => {
    setTableState(n);
    localStorage.setItem("qr_table", JSON.stringify(n));
  }, []);

  const setActiveOrderId = useCallback((id: string | null) => {
    setActiveOrderIdState(id);
    localStorage.setItem("qr_active_order", JSON.stringify(id));
  }, []);

  const addLine = useCallback((l: Omit<CartLine, "key">) => {
    setCart((c) => {
      const existing = c.find((x) => x.itemId === l.itemId && x.note === l.note);
      if (existing) return c.map((x) => (x === existing ? { ...x, quantity: x.quantity + l.quantity } : x));
      return [...c, { ...l, key: `${l.itemId}-${Date.now()}` }];
    });
  }, []);

  const updateQty = useCallback((key: string, qty: number) => {
    setCart((c) => (qty <= 0 ? c.filter((x) => x.key !== key) : c.map((x) => (x.key === key ? { ...x, quantity: qty } : x))));
  }, []);

  const unlockVip = useCallback(() => {
    if (!activeOrderId) return;
    setVipOrder(activeOrderId);
    localStorage.setItem("qr_vip_order", JSON.stringify(activeOrderId));
  }, [activeOrderId]);

  const value = useMemo<StoreValue>(
    () => ({
      table,
      setTable,
      cart,
      addLine,
      updateQty,
      clearCart: () => setCart([]),
      cartOpen,
      setCartOpen,
      activeOrderId,
      setActiveOrderId,
      vipUnlocked: !!activeOrderId && vipOrder === activeOrderId,
      unlockVip,
    }),
    [table, setTable, cart, addLine, updateQty, cartOpen, activeOrderId, setActiveOrderId, vipOrder, unlockVip],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const v = useContext(StoreCtx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}

export const gameKey = (game: "clock" | "match", orderId: string) => `qr_game_${game}_${orderId}`;
