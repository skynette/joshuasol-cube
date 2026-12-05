import { z } from "zod";

export const COUNTRIES = [
  "Portugal", "Spain", "France", "Germany", "Netherlands", "Italy", "Ireland", "United Kingdom",
  "United States", "Canada", "Mexico", "Brazil", "Argentina", "Australia", "New Zealand", "Japan",
  "Singapore", "Thailand", "Indonesia", "United Arab Emirates", "South Africa", "Kenya", "Ghana", "Nigeria",
] as const;

const text = (min: number, msg: string) => z.string().trim().min(min, msg);

export const contactSchema = z.object({
  email: z.string().trim().email("Enter an email address like name@example.com"),
  fullName: text(2, "Enter your full name"),
  address1: text(3, "Enter the street address"),
  city: text(1, "Enter a town or city"),
  postcode: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/, "Enter a postcode, 3 to 10 letters or numbers"),
  country: z.enum(COUNTRIES, { message: "Choose a country from the list" }),
});

export type Contact = z.infer<typeof contactSchema>;
export type ContactErrors = Partial<Record<keyof Contact, string>>;

export function validateContact(input: Record<string, string>): { ok: true; value: Contact } | { ok: false; errors: ContactErrors } {
  const r = contactSchema.safeParse(input);
  if (r.success) return { ok: true, value: r.data };
  const errors: ContactErrors = {};
  for (const i of r.error.issues) {
    const k = i.path[0] as keyof Contact;
    if (!errors[k]) errors[k] = i.message;
  }
  return { ok: false, errors };
}
