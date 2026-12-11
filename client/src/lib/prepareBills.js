// Fetches the tools that draw and preview a bill while the person is busy with
// something else, so the first preview does not wait for them. Skipped on a slow
// or limited connection, where it would only get in the way.
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

let started = false;

const gentle = () => {
  const link = navigator.connection;
  return !link || (!link.saveData && !/(^|-)2g$/.test(link.effectiveType || ""));
};

export function prepareBills() {
  if (started || !gentle()) return;
  started = true;
  const run = () => {
    import("./invoicePdf").then((m) => m.loadFonts()).catch(() => {});
    import("jspdf").catch(() => {});
    import("./invoiceLayout.js").catch(() => {});
    import("./renderBill.js").catch(() => {});
    import("pdfjs-dist/legacy/build/pdf.mjs").catch(() => {});
    // Only the file is wanted, so the browser keeps it for later
    fetch(workerUrl).catch(() => {});
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 10000 });
  else setTimeout(run, 4000);
}
