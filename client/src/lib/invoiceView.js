// What the invoice list can be sorted and filtered by.
import { periodRange } from "./period";

export const SORTS = [
  ["date_desc", "Invoice Date - Latest First"],
  ["date_asc", "Invoice Date - Oldest First"],
  ["amount_asc", "Invoice Amount - Low to High"],
  ["amount_desc", "Invoice Amount - High to Low"],
];

export const DATE_FILTERS = [
  ["month", "This Month"],
  ["last-month", "Last Month"],
  ["this-year", "Financial Year"],
  ["last-year", "Last Financial Year"],
  ["custom", "Custom Date"],
  ["all", "All Time"],
];

// The status choices share their keys with the quick chips on the list
export const STATUS_FILTERS = [
  ["all", "All"],
  ["partial", "Partial Due"],
  ["paid", "Paid"],
  ["unpaid", "Unpaid"],
  ["active", "Active"],
  ["cancelled", "Cancelled"],
];

export const DEFAULT_VIEW = { sort: "date_desc", period: "all", startDate: "", endDate: "", status: "all" };

// The dates a choice stands for ("" for no limit)
export function datesFor(view) {
  if (view.period === "all") return { startDate: "", endDate: "" };
  if (view.period === "custom") return { startDate: view.startDate, endDate: view.endDate };
  const { from, to } = periodRange(view.period === "month" ? "this-month" : view.period);
  return { startDate: from, endDate: to };
}

// The status choices that are also quick chips above the list
export const STATUS_CHIPS = ["partial", "paid", "unpaid", "active", "cancelled"];
