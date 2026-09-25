import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

type Table = "orders" | "order_items" | "menu_items";

/** Subscribe to postgres changes on the given tables; calls onChange with the event payload. */
export function useRealtime(
  channelName: string,
  tables: Table[],
  onChange: (p: { table: string; eventType: string; new: Record<string, unknown> }) => void,
  filter?: string,
) {
  const cb = useRef(onChange);
  cb.current = onChange;
  const key = tables.join(",");
  useEffect(() => {
    let ch = supabase.channel(`${channelName}-${Math.random().toString(36).slice(2)}`);
    for (const t of key.split(",")) {
      ch = ch.on(
        "postgres_changes",
        { event: "*", schema: "public", table: t, ...(filter && t !== "menu_items" ? { filter } : {}) },
        (p) => cb.current({ table: t, eventType: p.eventType, new: (p.new ?? {}) as Record<string, unknown> }),
      );
    }
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [channelName, key, filter]);
}
