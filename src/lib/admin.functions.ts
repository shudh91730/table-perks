import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const pinOk = (pin: string) => pin === (process.env["ADMIN_PIN"] || "1234");

export const verifyPin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ pin: z.string().max(12) }).parse(d))
  .handler(async ({ data }) => ({ ok: pinOk(data.pin) }));

export const updateMenuItem = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        pin: z.string().max(12),
        id: z.string().uuid(),
        is_available: z.boolean().optional(),
        is_secret_menu: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (!pinOk(data.pin)) throw new Error("Invalid PIN");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: { is_available?: boolean; is_secret_menu?: boolean } = {};
    if (data.is_available !== undefined) patch.is_available = data.is_available;
    if (data.is_secret_menu !== undefined) patch.is_secret_menu = data.is_secret_menu;
    const { error } = await supabaseAdmin.from("menu_items").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
