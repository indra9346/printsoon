import type { Address, OrderStatus } from "./schema";

/** Defaults come from the current PrintSoon website and WooCommerce settings. All editable in Admin > Settings. */
export const DEFAULTS = {
  phone: "+91 9535902690",
  whatsapp: "919535902690",
  email: "support@printsoon.in",
  address: "Bangalore - 560004",
  announcements: ["Free Shipping on Orders Above ₹1500", "Free Silver Coin on Purchases Above ₹4000", "Professional Design Support With Every Order"],
  shippingFlat: 15000,
  freeAbove: 150000,
  homeState: "Karnataka",
  homeFreeAbove: 50000,
  /** Lets customers place an order and pay after the team confirms the design. */
  payLater: true,
  /** Look of the whole shop: printsoon.in style, or the printmine.in format. Switched in Admin > Website format. */
  format: "printsoon" as "printsoon" | "printmine",
  instagram: "",
  facebook: "",
  youtube: "",
  linkedin: "",
};
export type Settings = typeof DEFAULTS;

export const STATUS: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  confirmed: "Order confirmed",
  design_approval: "Design approval",
  printing: "Printing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const FLOW: OrderStatus[] = ["awaiting_payment", "confirmed", "design_approval", "printing", "shipped", "delivered"];

export const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

export function shippingFor(s: Settings, afterDiscount: number, state: Address["state"] | "") {
  if (afterDiscount >= s.freeAbove) return 0;
  if (state === s.homeState && afterDiscount >= s.homeFreeAbove) return 0;
  return s.shippingFlat;
}
