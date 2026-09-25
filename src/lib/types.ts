import type { Database } from "@/integrations/supabase/types";

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type MenuItem = Database["public"]["Tables"]["menu_items"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"];
export type Voucher = Database["public"]["Tables"]["game_vouchers"]["Row"];
export type OrderStatus = "received" | "preparing" | "completed" | "cancelled";

export interface CartLine {
  key: string;
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  note: string;
  image: string | null;
}

export const money = (n: number | string) => `$${Number(n).toFixed(2)}`;
