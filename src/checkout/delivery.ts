export type DeliveryOption = "standard" | "express";

export const FREE_STANDARD_FROM = 5000;
export const DELIVERY: Record<DeliveryOption, { label: string; detail: string; cents: number }> = {
  standard: { label: "Standard", detail: "3–5 working days · free from $50", cents: 500 },
  express: { label: "Express", detail: "Next working day", cents: 1500 },
};

export function deliveryCents(option: DeliveryOption, subtotal: number): number {
  if (option === "standard" && subtotal >= FREE_STANDARD_FROM) return 0;
  return DELIVERY[option].cents;
}

export const totalCents = (subtotal: number, option: DeliveryOption) => subtotal + deliveryCents(option, subtotal);
