import assert from "node:assert/strict";
import test from "node:test";
import {
  campaignSettingsSchema,
  normalizeWhatsAppPhone,
  whatsappPreferenceInputSchema,
} from "./whatsapp-campaigns.validation";

test("customers may place an order without entering a number or opting in", () => {
  assert.equal(whatsappPreferenceInputSchema.safeParse({ phone: "", birthday: null, consent: false }).success, true);
});

test("explicit opt-in requires a valid WhatsApp number", () => {
  assert.equal(whatsappPreferenceInputSchema.safeParse({ phone: "", birthday: null, consent: true }).success, false);
  assert.equal(whatsappPreferenceInputSchema.safeParse({ phone: "12345", birthday: null, consent: true }).success, false);
  assert.equal(whatsappPreferenceInputSchema.safeParse({ phone: "+14155552671", birthday: null, consent: true }).success, true);
});

test("country-code numbers are normalized before saving", () => {
  assert.equal(normalizeWhatsAppPhone("+1 (415) 555-2671"), "+14155552671");
});

test("campaign timing is limited to 1 through 365 days", () => {
  const valid = {
    birthday_enabled: false,
    birthday_offer: "Birthday offer",
    winback_enabled: false,
    winback_after_days: 30,
    winback_offer: "Welcome-back offer",
  };
  assert.equal(campaignSettingsSchema.safeParse(valid).success, true);
  assert.equal(campaignSettingsSchema.safeParse({ ...valid, winback_after_days: 0 }).success, false);
  assert.equal(campaignSettingsSchema.safeParse({ ...valid, winback_after_days: 366 }).success, false);
});