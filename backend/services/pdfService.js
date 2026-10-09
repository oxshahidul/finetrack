import PDFDocument from "pdfkit";
import fs from "fs";

const fmtMoney = (n, symbol = "৳") => `${symbol}${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const humanType = (t) => ({
  class_miss: "Class Miss (Chocolate)",
  class_test_miss: "Class Test Miss (Kacchi)",
  a_plus: "A+ (Duck)",
  lab_miss: "Lab Miss",
  presentation_fee: "Presentation Fee",
  custom: "Custom",
}[t] || t);

export async function generateReceiptPdf(payment, settings) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A5", margin: 40 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const symbol = settings?.currencySymbol || "৳";
    const instName = settings?.institutionName || "FineTrack Academy";

    // Header
    doc.fontSize(20).fillColor("#1E3A8A").font("Helvetica-Bold").text(instName, { align: "center" });
    doc.moveDown(0.2);
    doc.fontSize(10).fillColor("#666").font("Helvetica").text("Payment Receipt", { align: "center" });
    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).strokeColor("#1E3A8A").lineWidth(1).stroke();
    doc.moveDown(0.6);

    // Receipt meta
    const startY = doc.y;
    doc.fontSize(10).fillColor("#000").font("Helvetica-Bold").text(`Receipt No:`, 40, startY);
    doc.font("Helvetica").text(payment.receiptNo, 130, startY);
    doc.font("Helvetica-Bold").text(`Date:`, 40, startY + 16);
    doc.font("Helvetica").text(new Date(payment.paymentDate).toLocaleString(), 130, startY + 16);
    doc.font("Helvetica-Bold").text(`Method:`, 40, startY + 32);
    doc.font("Helvetica").text(payment.method.toUpperCase(), 130, startY + 32);
    if (payment.transactionId) {
      doc.font("Helvetica-Bold").text(`Txn ID:`, 40, startY + 48);
      doc.font("Helvetica").text(payment.transactionId, 130, startY + 48);
    }
    doc.moveDown(2.5);

    // Student info
    const student = payment.student || {};
    doc.font("Helvetica-Bold").fontSize(11).fillColor("#1E3A8A").text("Student Information", { underline: true });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#000");
    doc.font("Helvetica-Bold").text(`Name: `, 40, doc.y, { continued: true });
    doc.font("Helvetica").text(student.name || "");
    doc.font("Helvetica-Bold").text(`Student ID: `, 40, doc.y, { continued: true });
    doc.font("Helvetica").text(student.studentId || "");
    doc.font("Helvetica-Bold").text(`Department: `, 40, doc.y, { continued: true });
    doc.font("Helvetica").text(`${student.department || ""}  |  Semester ${student.semester || "-"}  |  Batch ${student.batch || "-"}`);
    doc.moveDown(0.6);

    // Amount box
    const boxY = doc.y;
    doc.rect(40, boxY, doc.page.width - 80, 70).fillAndStroke("#F0F7FF", "#1E3A8A");
    doc.fillColor("#000").font("Helvetica-Bold").fontSize(11).text("Amount Paid", 60, boxY + 12);
    doc.font("Helvetica").fontSize(22).fillColor("#1E3A8A").text(fmtMoney(payment.amount, symbol), 60, boxY + 30);
    doc.font("Helvetica").fontSize(10).fillColor("#666").text(`Payment Type: ${payment.paymentType}`, 60, boxY + 56);
    doc.moveDown(3);

    // Footer
    doc.fontSize(9).fillColor("#999").font("Helvetica-Oblique").text(
      `Received by: ${payment.receivedBy?.name || payment.teacherName || ""}  •  This is a computer-generated receipt.`,
      40, doc.page.height - 60, { align: "center" }
    );

    doc.end();
  });
}

export async function generateReportPdf(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const { range, from, to, payments, penalties, settings } = data;
    const symbol = settings?.currencySymbol || "৳";
    const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
    const totalPenalty = penalties.reduce((s, p) => s + p.amount, 0);

    // Header
    doc.fontSize(22).fillColor("#1E3A8A").font("Helvetica-Bold").text(settings?.institutionName || "FineTrack Academy", { align: "center" });
    doc.moveDown(0.2);
    doc.fontSize(14).fillColor("#333").font("Helvetica-Bold").text(`Penalty Report — ${range.toUpperCase()}`, { align: "center" });
    doc.moveDown(0.2);
    doc.fontSize(10).fillColor("#666").font("Helvetica").text(
      `${from ? new Date(from).toLocaleDateString() : ""} — ${to ? new Date(to).toLocaleDateString() : ""}`,
      { align: "center" }
    );
    doc.moveDown(0.8);
    doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor("#1E3A8A").lineWidth(1).stroke();
    doc.moveDown(0.6);

    // Summary cards
    const cardW = (doc.page.width - 100 - 30) / 2;
    const cardH = 70;
    const y1 = doc.y;
    doc.rect(50, y1, cardW, cardH).fillAndStroke("#F0F7FF", "#1E3A8A");
    doc.fillColor("#666").font("Helvetica").fontSize(10).text("Total Collected", 65, y1 + 12);
    doc.fillColor("#1E3A8A").font("Helvetica-Bold").fontSize(20).text(fmtMoney(totalCollected, symbol), 65, y1 + 30);

    doc.rect(50 + cardW + 30, y1, cardW, cardH).fillAndStroke("#FFF7ED", "#F59E0B");
    doc.fillColor("#666").font("Helvetica").fontSize(10).text("Total Penalty", 65 + cardW + 30, y1 + 12);
    doc.fillColor("#B45309").font("Helvetica-Bold").fontSize(20).text(fmtMoney(totalPenalty, symbol), 65 + cardW + 30, y1 + 30);
    doc.moveDown(4);

    // Payments table
    doc.fontSize(13).fillColor("#1E3A8A").font("Helvetica-Bold").text("Payments", 50);
    doc.moveDown(0.3);
    drawTable(doc, ["Receipt", "Date", "Student", "Method", "Amount"], payments.slice(0, 25).map((p) => [
      p.receiptNo,
      new Date(p.paymentDate).toLocaleDateString(),
      (p.student?.name || "").slice(0, 24),
      p.method.toUpperCase(),
      fmtMoney(p.amount, symbol),
    ]), [50, doc.page.width - 50]);

    doc.moveDown(1);
    doc.fontSize(13).fillColor("#1E3A8A").font("Helvetica-Bold").text("Penalties", 50);
    doc.moveDown(0.3);
    drawTable(doc, ["Date", "Student", "Type", "Reason", "Amount"], penalties.slice(0, 25).map((p) => [
      new Date(p.date).toLocaleDateString(),
      (p.student?.name || "").slice(0, 22),
      humanType(p.type),
      (p.reason || "").slice(0, 30),
      fmtMoney(p.amount, symbol),
    ]), [50, doc.page.width - 50]);

    doc.end();
  });
}

function drawTable(doc, headers, rows, [xLeft, xRight]) {
  const rowH = 22;
  const cols = headers.length;
  const totalW = xRight - xLeft;
  const colW = totalW / cols;
  let y = doc.y;

  // header
  doc.rect(xLeft, y, totalW, rowH).fill("#1E3A8A");
  doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(9);
  headers.forEach((h, i) => {
    doc.text(h, xLeft + i * colW + 6, y + 7, { width: colW - 12 });
  });
  y += rowH;

  if (rows.length === 0) {
    doc.fillColor("#666").font("Helvetica-Oblique").fontSize(10).text("No records", xLeft + 6, y + 6);
    y += rowH;
    doc.y = y;
    return;
  }

  rows.forEach((r, ri) => {
    if (ri % 2 === 0) doc.rect(xLeft, y, totalW, rowH).fill("#F5F8FF");
    doc.fillColor("#000").font("Helvetica").fontSize(9);
    r.forEach((c, i) => {
      doc.text(String(c ?? ""), xLeft + i * colW + 6, y + 7, { width: colW - 12 });
    });
    y += rowH;
  });
  doc.y = y;
}

export default { generateReceiptPdf, generateReportPdf };
