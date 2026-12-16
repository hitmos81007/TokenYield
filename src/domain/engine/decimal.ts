import Decimal from "decimal.js";

// Two safe-integer quantities, a 24-digit rate and a sum fit within 60 digits.
export const CostDecimal = Decimal.clone({ precision: 60 });
