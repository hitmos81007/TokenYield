import type Decimal from "decimal.js";

export function usd(amount: Decimal): string {
  const [whole, cents] = amount.abs().toFixed(2, 4).split(".");
  return `${amount.isNegative() ? "−" : ""}$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}

export function volume(amount: Decimal): string {
  const [whole, fraction] = amount.toFixed().split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
}
