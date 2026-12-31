import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const isValidPin = (pin: string) => pin === (process.env["ADMIN_PIN"] || "1234");

const campaignSettingsSchema = z.object({
  birthday_enabled: z.boolean(),
  birthday_offer: z.string().trim().min(1).max(160),
  winback_enabled: z.boolean(),
  winback_after_days: z.number().int().min(1).max(365),
  winback_offer: z.string().trim().min(1).max(160),
});

export const saveWhatsAppPreference = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        phone: z.string().max(40),
        birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        consent: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const phone = data.phone.trim().replace(/[\s().-]/g, "");
    if (!phone) {
      if (data.consent) throw new Error("Enter a WhatsApp number to opt in.");
      return { ok: true, action: "skipped" };
    }
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error("Enter the number with its country code.");

    let birthday: string | null = data.birthday;
    if (birthday) {
      const parsed = new Date(`${birthday}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== birthday) {
        throw new Error("Enter a valid birthday.");
      }
      if (birthday > new Date().toISOString().slice(0, 10)) throw new Error("Birthday can't be in the future.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    if (data.consent) {
      const { error } = await supabaseAdmin.from("whatsapp_subscribers").upsert(
        {
          phone_e164: phone,
          birthday,
          opted_in: true,
          opted_in_at: now,
          opted_out_at: null,
          consent_updated_at: now,
          last_visit_at: now,
          updated_at: now,
        },
        { onConflict: "phone_e164" },
      );
      if (error) throw new Error("Your WhatsApp preference couldn't be saved.");
      return { ok: true, action: "opted-in" };
    }

    const { error } = await supabaseAdmin
      .from("whatsapp_subscribers")
      .update({ opted_in: false, opted_out_at: now, consent_updated_at: now, last_visit_at: now, updated_at: now })
      .eq("phone_e164", phone);
    if (error) throw new Error("Your WhatsApp preference couldn't be saved.");
    return { ok: true, action: "opted-out" };
  });

export const getWhatsAppCampaignSettings = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ pin: z.string().max(12) }).parse(data))
  .handler(async ({ data }) => {
    if (!isValidPin(data.pin)) throw new Error("Manager access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [settingsResult, subscribersResult] = await Promise.all([
      supabaseAdmin.from("whatsapp_campaign_settings").select("*").eq("id", 1).single(),
      supabaseAdmin.from("whatsapp_subscribers").select("id", { count: "exact", head: true }).eq("opted_in", true),
    ]);
    if (settingsResult.error) throw new Error("Campaign settings couldn't be loaded.");
    if (subscribersResult.error) throw new Error("Subscriber count couldn't be loaded.");
    return {
      settings: settingsResult.data,
      subscriberCount: subscribersResult.count ?? 0,
      whatsappConnected: Boolean(process.env["WHATSAPP_API_KEY"] && process.env["LOVABLE_API_KEY"]),
    };
  });

export const updateWhatsAppCampaignSettings = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({ pin: z.string().max(12) })
      .extend(campaignSettingsSchema.shape)
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (!isValidPin(data.pin)) throw new Error("Manager access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { pin: _pin, ...settings } = data;
    const { error } = await supabaseAdmin
      .from("whatsapp_campaign_settings")
      .update({ ...settings, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) throw new Error("Campaign settings couldn't be saved.");
    return { ok: true };
  });