// pages/api/monitors/[id]/checks.ts
import PDFDocument from "pdfkit";
import { getHistory } from "@/lib/history";
import { prisma } from "@/lib/prisma";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const id = Number(req.query.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "id must be a number" });
  }

  const monitor = await prisma.monitor.findUnique({ where: { id } });
  if (monitor === null) {
    return res.status(404).json({ error: "Monitor not found" });
  }

  const limit = Number(req.query.limit) || 10;
  const history = await getHistory(id, limit);

  if (req.query.format === "pdf") {
    const doc = new PDFDocument({
      margin: 50,
      size: "A4",
      bufferPages: true, // needed for page numbering
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="monitor-${id}-report.pdf"`);
    doc.pipe(res);

    const left = doc.page.margins.left;
    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    // ---------- Header ----------
    doc.font("Helvetica-Bold").fontSize(22).fillColor("#111827").text("PingBoard report");
    doc.font("Helvetica").fontSize(9).fillColor("#6b7280")
      .text(`Generated ${new Date().toISOString().slice(0, 10)}`);

    doc.moveDown(1);
    doc.strokeColor("#e5e7eb").lineWidth(1)
      .moveTo(left, doc.y).lineTo(left + pageWidth, doc.y).stroke();
    doc.moveDown(1);

    // ---------- Monitor info ----------
    doc.font("Helvetica-Bold").fontSize(14).fillColor("#111827").text(monitor.name);
    doc.font("Helvetica").fontSize(9).fillColor("#6b7280").text(monitor.url);
    doc.moveDown(1.2);

    // ---------- Summary cards ----------
    const summaryY = doc.y;
    const cardH = 56;
    const gap = 10;
    const cardW = (pageWidth - gap * 2) / 3;
    const metrics = [
      { label: "UPTIME", value: history.uptimePercent === null ? "-" : `${history.uptimePercent}%` },
      { label: "TOTAL CHECKS", value: String(history.total) },
      { label: "AVG RESPONSE", value: history.avgResponseMs === null ? "-" : `${history.avgResponseMs} ms` },
    ];
    metrics.forEach((m, i) => {
      const x = left + i * (cardW + gap);
      doc.roundedRect(x, summaryY, cardW, cardH, 6).fillAndStroke("#f9fafb", "#e5e7eb");
      doc.font("Helvetica").fontSize(7).fillColor("#6b7280")
        .text(m.label, x + 12, summaryY + 12, { width: cardW - 24, characterSpacing: 0.5 });
      doc.font("Helvetica-Bold").fontSize(16).fillColor("#111827")
        .text(m.value, x + 12, summaryY + 26, { width: cardW - 24 });
    });

    doc.y = summaryY + cardH + 24;

    // ---------- Checks table ----------
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111827").text("Recent checks");
    doc.moveDown(0.5);

    const cols = [
      { label: "Time", w: 0.28 },
      { label: "Result", w: 0.12 },
      { label: "Code", w: 0.10 },
      { label: "Response", w: 0.16 },
      { label: "Error", w: 0.34 },
    ];
    const rowH = 20;

    const drawRow = (
      cells: string[],
      y: number,
      opts: { header?: boolean; ok?: boolean; shaded?: boolean } = {}
    ) => {
      if (opts.shaded) {
        doc.rect(left, y, pageWidth, rowH).fill("#f9fafb");
      }
      let x = left;
      cells.forEach((cell, i) => {
        const w = cols[i].w * pageWidth;
        let color = "#111827";
        let font = "Helvetica";
        if (opts.header) {
          color = "#6b7280";
          font = "Helvetica-Bold";
        } else if (i === 1) {
          color = opts.ok ? "#059669" : "#dc2626";
          font = "Helvetica-Bold";
        }
        doc.font(font).fontSize(opts.header ? 7 : 9).fillColor(color)
          .text(cell, x + 8, y + 6, { width: w - 16, ellipsis: true, lineBreak: false });
        x += w;
      });
    };

    const drawTableHeader = (y: number) => {
      drawRow(cols.map((c) => c.label), y, { header: true });
      doc.strokeColor("#e5e7eb").lineWidth(0.5)
        .moveTo(left, y + rowH).lineTo(left + pageWidth, y + rowH).stroke();
    };

    let tableY = doc.y;
    drawTableHeader(tableY);
    tableY += rowH;

    if (history.checks.length === 0) {
      doc.font("Helvetica").fontSize(9).fillColor("#6b7280")
        .text("No checks recorded yet.", left + 8, tableY + 8);
    } else {
      const bottomLimit = doc.page.height - doc.page.margins.bottom - 40;
      history.checks.forEach((c, idx) => {
        if (tableY + rowH > bottomLimit) {
          doc.addPage();
          tableY = doc.page.margins.top;
          drawTableHeader(tableY);
          tableY += rowH;
        }
        const time = c.createdAt.slice(0, 19).replace("T", " ");
        const result = c.ok ? "OK" : "FAIL";
        drawRow(
          [time, result, String(c.statusCode ?? "-"), `${c.responseMs} ms`, c.error ?? ""],
          tableY,
          { ok: c.ok, shaded: idx % 2 === 1 }
        );
        tableY += rowH;
      });
    }

    // ---------- Page footers ----------
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(range.start + i);
      doc.font("Helvetica").fontSize(8).fillColor("#9ca3af")
        .text(`Page ${i + 1} of ${range.count}`, left, doc.page.height - 30, {
          width: pageWidth,
          align: "center",
          lineBreak: false,
        });
    }

    doc.end();
    await new Promise((resolve) => res.on("finish", resolve));
    return;
  }

  return res.status(200).json(history);
}