import { z } from "zod";

export const campaignSettingsSchema = z.object({
  birthday_enabled: z.boolean(),
  birthday_offer: z.string().trim().min(1).max(160),
  winback_enabled: z.boolean(),
  winback_after_days: z.number().int().min(1).max(365),
  winback_offer: z.string().trim().min(1).max(160),
});

export function normalizeWhatsAppPhone(phone: string) {
  const normalized = phone.trim().replace(/[\s().-]/g, "");
  if (normalized && !/^\+[1-9]\d{7,14}$/.test(normalized)) {
    throw new Error("Enter the number with its country code.");
  }
  return normalized;
}

export const whatsappPreferenceInputSchema = z
  .object({
    phone: z.string().max(40),
    birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    consent: z.boolean(),
  })
  .superRefine((data, context) => {
    const phone = data.phone.trim().replace(/[\s().-]/g, "");
    if (data.consent && !phone) {
      context.addIssue({ code: "custom", path: ["phone"], message: "Enter a WhatsApp number to opt in." });
    } else if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) {
      context.addIssue({ code: "custom", path: ["phone"], message: "Enter the number with its country code." });
    }
  });