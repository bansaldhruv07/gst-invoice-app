// The extra charges and TCS held by the invoice form, and how they are sent.
import { CHARGES } from "./gst";

export const EMPTY_OTHER = {
  charges: {}, preference: "exclusive", tcsEnabled: false, tcsMode: "percent_taxable", tcsValue: "",
};

// The charges as they are sent to the server and used in the totals
export function chargeList(other) {
  return CHARGES
    .map(([key]) => ({ key, ...other.charges[key] }))
    .filter((c) => Number(c.amount) > 0)
    .map((c) => ({ key: c.key, name: c.key === "other" ? c.name || "" : "", amount: Number(c.amount), gstPercent: Number(c.gstPercent ?? 18) }));
}
