// One line at the foot of every page, saying where the bill was made
export const BRAND_FOOTER = "Made with MunimBook";

export function addBrandFooter(doc) {
  for (let page = 1; page <= doc.getNumberOfPages(); page += 1) {
    doc.setPage(page);
    doc.setFont("DejaVuSans", "normal");
    doc.setFontSize(7);
    doc.setTextColor(130, 138, 156);
    doc.text(BRAND_FOOTER, 105, 293, { align: "center" });
  }
}
