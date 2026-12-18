// History is owner-protected and can be returned as JSON or rendered into a downloadable PDF.
import PDFDocument from "pdfkit";
import { getHistory } from "@/lib/history";
import { currentMonitor, withOwnedMonitor } from "@/lib/middleware/ownedMonitor";
import { withAuth } from "@/lib/middleware/auth";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
import { parseLimit } from "@/lib/validate";
import { AppError } from "@/lib/errors";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const monitor = currentMonitor(req);
  const limit = parseLimit(req.query.limit, 10);
  if (limit === null) throw new AppError(400, "limit must be a whole number from 1 to 50");
  const history = await getHistory(monitor.id, limit);
  if (req.query.format !== "pdf") return res.status(200).json(history);

  const doc = new PDFDocument({ margin: 50, size: "A4", bufferPages: true });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="monitor-${monitor.id}-report.pdf"`);
  doc.pipe(res);
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  doc.font("Helvetica-Bold").fontSize(22).fillColor("#111827").text("PingBoard report");
  doc.font("Helvetica").fontSize(9).fillColor("#6b7280").text(`Generated ${new Date().toISOString().slice(0, 10)}`);
  doc.moveDown();
  doc.font("Helvetica-Bold").fontSize(15).fillColor("#111827").text(monitor.name);
  doc.font("Helvetica").fontSize(9).fillColor("#6b7280").text(monitor.url);
  doc.moveDown();
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#111827").text("Summary");
  doc.font("Helvetica").fontSize(10).text(`Uptime: ${history.uptimePercent === null ? "-" : `${history.uptimePercent}%`}`);
  doc.text(`Total checks: ${history.total}`);
  doc.text(`Average response: ${history.avgResponseMs === null ? "-" : `${history.avgResponseMs} ms`}`);
  doc.moveDown();
  doc.font("Helvetica-Bold").fontSize(12).text("Recent checks");
  const columns = [0.28, 0.14, 0.12, 0.16, 0.30];
  const headers = ["Time", "Result", "Code", "Response", "Error"];
  const rowHeight = 22;
  const drawRow = (values: string[], y: number, header = false) => {
    let x = left;
    values.forEach((value, i) => {
      const w = width * columns[i];
      doc.font(header ? "Helvetica-Bold" : "Helvetica").fontSize(header ? 8 : 8)
        .fillColor(header ? "#4b5563" : "#111827")
        .text(value, x + 4, y + 6, { width: w - 8, ellipsis: true, lineBreak: false });
      x += w;
    });
    doc.strokeColor("#e5e7eb").moveTo(left, y + rowHeight).lineTo(left + width, y + rowHeight).stroke();
  };
  let y = doc.y + 8;
  drawRow(headers, y, true); y += rowHeight;
  for (const c of history.checks) {
    if (y + rowHeight > doc.page.height - doc.page.margins.bottom - 30) {
      doc.addPage(); y = doc.page.margins.top; drawRow(headers, y, true); y += rowHeight;
    }
    drawRow([
      c.createdAt.slice(0, 19).replace("T", " "), c.ok ? "OK" : "FAIL",
      String(c.statusCode ?? "-"), `${c.responseMs} ms`, c.error ?? "",
    ], y);
    y += rowHeight;
  }
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(pages.start + i);
    doc.font("Helvetica").fontSize(8).fillColor("#9ca3af")
      .text(`Page ${i + 1} of ${pages.count}`, left, doc.page.height - 30, { width, align: "center" });
  }
  doc.end();
  return;
}
export default withLogger(withErrorHandler(
  withMethods(["GET"])(withAuth(withOwnedMonitor(handler)))
));
