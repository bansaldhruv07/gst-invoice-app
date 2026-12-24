// Colourful shortcuts to the main parts of the app, shown on the Overview.
import { Link } from "react-router-dom";
import {
  FileText, ClipboardList, Users, Package, Boxes, ShoppingCart, Wallet, CalendarCheck, BarChart3, ChevronRight, Truck, FileSearch, Settings,
} from "lucide-react";
import { useCan } from "../context/AuthContext";
import { useT } from "../i18n/context";

// [label, small note, link, icon, ability needed, colours]
const TILES = [
  ["My Invoices", "Bills and payments", "/invoices", FileText, null, "from-sky-500 to-blue-600 shadow-blue-200"],
  ["Quotations", "Estimates to send", "/quotations", ClipboardList, null, "from-violet-500 to-purple-600 shadow-purple-200"],
  ["Ledgers", "Who owes what", "/buyers", Users, null, "from-teal-500 to-emerald-600 shadow-emerald-200"],
  ["Products", "Items and prices", "/items", Package, null, "from-orange-400 to-orange-600 shadow-orange-200"],
  ["Inventory", "Stock in hand", "/stock", Boxes, "stock", "from-amber-400 to-amber-600 shadow-amber-200"],
  ["Sellers", "Who you buy from", "/sellers", Truck, "sellers", "from-cyan-500 to-sky-600 shadow-sky-200"],
  ["Purchases", "Bills you paid", "/purchases", ShoppingCart, "purchases", "from-rose-400 to-rose-600 shadow-rose-200"],
  ["Expenses", "Rent, power, travel", "/expenses", Wallet, "expenses", "from-pink-400 to-fuchsia-600 shadow-pink-200"],
  ["Attendance", "Staff and wages", "/attendance", CalendarCheck, "workers", "from-lime-500 to-green-600 shadow-green-200"],
  ["Reports", "Sales, GST, profit", "/reports", BarChart3, "reports", "from-indigo-500 to-indigo-700 shadow-indigo-200"],
  ["HSN Finder", "Codes and GST rates", "/hsn-finder", FileSearch, null, "from-slate-600 to-slate-800 shadow-slate-300"],
  ["Settings", "Business, bank, bill design", "/settings", Settings, null, "from-blue-700 to-slate-900 shadow-blue-200"],
];

export default function QuickNav() {
  const can = useCan();
  const t = useT();
  const tiles = TILES.filter(([, , , , need]) => !need || can(need));

  return (
    <nav aria-label={t("Quick navigation")}>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 stagger">
        {tiles.map(([label, note, to, Icon, , colours]) => (
          <li key={to}>
            <Link to={to}
              className={`group relative flex h-full min-h-[5.5rem] items-end overflow-hidden rounded-2xl bg-gradient-to-br p-3.5 text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${colours}`}>
              {/* Decorative clipart */}
              <span aria-hidden="true" className="absolute -right-4 -top-5 h-20 w-20 rounded-full bg-white/15" />
              <span aria-hidden="true" className="absolute right-6 top-9 h-6 w-6 rounded-full bg-white/10" />
              <Icon aria-hidden="true" className="absolute right-2.5 top-2.5 h-9 w-9 -rotate-12 text-white/90 drop-shadow transition group-hover:rotate-0 group-hover:scale-110" strokeWidth={1.75} />
              <span className="relative min-w-0">
                <span className="block text-sm font-bold leading-tight">{t(label)}</span>
                <span className="mt-0.5 flex items-center gap-0.5 text-[11px] text-white/85">
                  {t(note)} <ChevronRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
