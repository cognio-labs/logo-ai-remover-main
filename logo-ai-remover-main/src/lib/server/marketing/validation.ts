import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { z } from "zod";
import { LANGUAGES } from "./config";

// The exact wording shown next to each checkbox is stored with the consent record.
export const CONSENT_TEXT = {
  email:
    "Email me Bellix product news and tutorials, at most one promotional email a week. I can unsubscribe at any time.",
  whatsapp:
    "Send me Bellix updates on WhatsApp, at most one promotional message a week. Reply STOP to unsubscribe.",
  sms: "Text me Bellix updates, at most one promotional message a week. Msg & data rates may apply. Reply STOP to opt out.",
  push: "Allowed browser notifications from Bellix.",
} as const;

export function isValidTimezone(tz: string) {
  if (!tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
export function isValidCountry(code: string) {
  if (!/^[A-Z]{2}$/u.test(code)) return false;
  const name = regionNames.of(code);
  return Boolean(name && name !== code);
}

export function normalizePhone(raw: string, country: string | null) {
  const parsed = parsePhoneNumberFromString(
    raw.trim(),
    (country || undefined) as CountryCode | undefined,
  );
  if (!parsed || !parsed.isValid()) return null;
  return { e164: parsed.number as string, country: parsed.country ?? null };
}

export const signupSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).email().optional().or(z.literal("")),
    phone: z.string().trim().max(32).optional().or(z.literal("")),
    country: z
      .string()
      .trim()
      .toUpperCase()
      .refine(isValidCountry, "Choose your country.")
      .optional()
      .or(z.literal("")),
    language: z.enum(LANGUAGES).default("en"),
    timezone: z.string().trim().max(64).refine(isValidTimezone).optional().or(z.literal("")),
    channels: z
      .array(z.enum(["email", "whatsapp", "sms"]))
      .min(1, "Choose at least one channel.")
      .max(3),
    consent: z.literal(true, { errorMap: () => ({ message: "Please tick the consent box." }) }),
    source: z
      .string()
      .trim()
      .max(40)
      .regex(/^[a-z0-9_-]*$/u)
      .default("website"),
    company: z.string().max(0).optional(), // honeypot: must stay empty
  })
  .superRefine((value, ctx) => {
    if (value.channels.includes("email") && !value.email) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Enter your email address." });
    }
    if ((value.channels.includes("whatsapp") || value.channels.includes("sms")) && !value.phone) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Enter your mobile number with country code.",
      });
    }
  });

export type SignupInput = z.infer<typeof signupSchema>;

export const pushSchema = z.object({
  subscriptionId: z.string().trim().uuid(),
  language: z.enum(LANGUAGES).default("en"),
  timezone: z.string().trim().max(64).refine(isValidTimezone).optional().or(z.literal("")),
});
