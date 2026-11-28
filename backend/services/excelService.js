import ExcelJS from "exceljs";
import Student from "../models/Student.js";

export async function exportStudentsExcel(students) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Students");
  ws.columns = [
    { header: "Student ID", key: "studentId", width: 14 },
    { header: "Name", key: "name", width: 28 },
    { header: "Email", key: "email", width: 28 },
    { header: "Phone", key: "phone", width: 14 },
    { header: "Department", key: "department", width: 22 },
    { header: "Semester", key: "semester", width: 10 },
    { header: "Batch", key: "batch", width: 10 },
    { header: "Roll No", key: "rollNumber", width: 12 },
    { header: "Status", key: "status", width: 12 },
    { header: "Chocolate", key: "chocolate", width: 12 },
    { header: "Kacchi", key: "kacchi", width: 12 },
    { header: "Duck", key: "duck", width: 10 },
    { header: "A+ Count", key: "aPlusCount", width: 10 },
    { header: "Total Due", key: "totalDue", width: 12 },
    { header: "Total Paid", key: "totalPaid", width: 12 },
  ];
  ws.getRow(1).font = { bold: true, color: "FFFFFFFF" };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
  ws.getRow(1).alignment = { vertical: "middle", horizontal: "center" };

  students.forEach((s) => {
    ws.addRow({
      studentId: s.studentId,
      name: s.name,
      email: s.email,
      phone: s.phone,
      department: s.department,
      semester: s.semester,
      batch: s.batch,
      rollNumber: s.rollNumber,
      status: s.status,
      chocolate: s.summary?.chocolate || 0,
      kacchi: s.summary?.kacchi || 0,
      duck: s.summary?.duck || 0,
      aPlusCount: s.summary?.aPlusCount || 0,
      totalDue: s.summary?.totalDue || 0,
      totalPaid: s.summary?.totalPaid || 0,
    });
  });

  ws.eachRow((row, i) => {
    if (i > 1) row.alignment = { vertical: "middle" };
  });

  return wb.xlsx.writeBuffer();
}

export async function importStudentsExcel(filePath, teacher) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const ws = wb.getWorksheet(1);
  if (!ws) throw new Error("Excel file is empty.");

  // Excel turns values like "Bu@1234" into hyperlink objects { text, hyperlink }.
  // Without this, String(value) becomes "[object Object]" — a common login failure.
  const cellText = (v) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "object") {
      if (v.text !== undefined) return String(v.text);
      if (v.richText) return v.richText.map((r) => r.text).join("");
      if (v.result !== undefined) return String(v.result);
      return "";
    }
    return String(v);
  };

  const rows = [];
  const headers = [];
  ws.getRow(1).eachCell((cell, col) => {
    headers[col] = cellText(cell.value).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  });

  ws.eachRow((row, i) => {
    if (i === 1) return;
    const obj = {};
    row.eachCell((cell, col) => {
      const key = headers[col];
      if (key) obj[key] = cellText(cell.value).trim();
    });
    if (obj.student_id || obj.studentid || obj.email) rows.push(obj);
  });

  let created = 0;
  let skipped = 0;
  for (const r of rows) {
    const studentId = (r.student_id || r.studentid || "").toString().trim().toUpperCase();
    const name = (r.name || r.full_name || r.fullname || "").toString().trim();
    // Email optional — auto-generate from student ID (matches template + manual form)
    const email = (r.email || (studentId ? `${studentId.toLowerCase()}@student.finetrack.edu` : "")).toString().trim().toLowerCase();
    if (!studentId || !email || !name) { skipped++; continue; }

    const exists = await Student.findOne({ $or: [{ email }, { studentId }] });
    if (exists) { skipped++; continue; }

    // Plain password — the Student model's pre-save hook hashes it (do NOT pre-hash here)
    // Default is Bu@1234 (institution default; students log in with Student ID)
    const plainPassword = r.password || "Bu@1234";

    await Student.create({
      name,
      studentId,
      email,
      password: plainPassword,
      phone: (r.phone || "").toString(),
      department: (r.department || "CSE").toString(),
      semester: Number(r.semester) || 1,
      batch: (r.batch || new Date().getFullYear().toString()).toString(),
      rollNumber: (r.roll_no || r.rollnumber || "").toString(),
      status: (r.status || "active").toString(),
    });
    created++;
  }

  return { created, skipped, total: rows.length };
}

export async function exportReportExcel(data) {
  const wb = new ExcelJS.Workbook();
  const { range, from, to, payments, penalties, settings } = data;

  // Summary sheet
  const summaryWs = wb.addWorksheet("Summary");
  summaryWs.columns = [
    { header: "Metric", key: "metric", width: 32 },
    { header: "Value", key: "value", width: 24 },
  ];
  summaryWs.getRow(1).font = { bold: true, color: "FFFFFFFF" };
  summaryWs.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
  const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
  const totalPenalty = penalties.reduce((s, p) => s + p.amount, 0);
  summaryWs.addRows([
    { metric: "Institution", value: settings.institutionName || "FineTrack" },
    { metric: "Range", value: range },
    { metric: "From", value: from?.toISOString?.() || "" },
    { metric: "To", value: to?.toISOString?.() || "" },
    { metric: "Total Collected", value: totalCollected },
    { metric: "Total Penalty Amount", value: totalPenalty },
    { metric: "Payments Count", value: payments.length },
    { metric: "Penalties Count", value: penalties.length },
  ]);

  // Payments sheet
  if (payments.length) {
    const payWs = wb.addWorksheet("Payments");
    payWs.columns = [
      { header: "Receipt No", key: "receiptNo", width: 22 },
      { header: "Date", key: "paymentDate", width: 22 },
      { header: "Student", key: "studentName", width: 28 },
      { header: "Student ID", key: "studentId", width: 14 },
      { header: "Department", key: "department", width: 22 },
      { header: "Method", key: "method", width: 12 },
      { header: "Txn ID", key: "transactionId", width: 18 },
      { header: "Type", key: "paymentType", width: 12 },
      { header: "Amount", key: "amount", width: 12 },
      { header: "Received By", key: "receivedBy", width: 20 },
    ];
    payWs.getRow(1).font = { bold: true, color: "FFFFFFFF" };
    payWs.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    payments.forEach((p) => {
      payWs.addRow({
        receiptNo: p.receiptNo,
        paymentDate: p.paymentDate,
        studentName: p.student?.name || "",
        studentId: p.student?.studentId || "",
        department: p.student?.department || "",
        method: p.method,
        transactionId: p.transactionId,
        paymentType: p.paymentType,
        amount: p.amount,
        receivedBy: p.receivedBy?.name || p.teacherName || "",
      });
    });
  }

  // Penalties sheet
  if (penalties.length) {
    const penWs = wb.addWorksheet("Penalties");
    penWs.columns = [
      { header: "Date", key: "date", width: 22 },
      { header: "Student", key: "studentName", width: 28 },
      { header: "Student ID", key: "studentId", width: 14 },
      { header: "Department", key: "department", width: 22 },
      { header: "Semester", key: "semester", width: 10 },
      { header: "Type", key: "type", width: 18 },
      { header: "Subject", key: "subject", width: 18 },
      { header: "Course", key: "course", width: 18 },
      { header: "Reason", key: "reason", width: 32 },
      { header: "Qty", key: "quantity", width: 8 },
      { header: "Amount", key: "amount", width: 12 },
      { header: "Status", key: "status", width: 12 },
      { header: "Teacher", key: "teacherName", width: 20 },
    ];
    penWs.getRow(1).font = { bold: true, color: "FFFFFFFF" };
    penWs.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    penalties.forEach((p) => {
      penWs.addRow({
        date: p.date,
        studentName: p.student?.name || "",
        studentId: p.student?.studentId || "",
        department: p.department,
        semester: p.semester,
        type: p.type,
        subject: p.subject,
        course: p.course,
        reason: p.reason,
        quantity: p.quantity,
        amount: p.amount,
        status: p.status,
        teacherName: p.teacherName,
      });
    });
  }

  return wb.xlsx.writeBuffer();
}

export function exportReportCsv(data) {
  const { payments, penalties } = data;
  const lines = [];
  lines.push("Section,Receipt/Date,Student,StudentID,Department,Method/Type,Amount,Status");
  payments.forEach((p) => {
    lines.push([
      "Payment",
      p.receiptNo,
      p.student?.name || "",
      p.student?.studentId || "",
      p.student?.department || "",
      p.method,
      p.amount,
      p.paymentType,
    ].map((v) => `"${String(v || "").replace(/"/g, '""')}"`).join(","));
  });
  penalties.forEach((p) => {
    lines.push([
      "Penalty",
      new Date(p.date).toISOString(),
      p.student?.name || "",
      p.student?.studentId || "",
      p.department,
      p.type,
      p.amount,
      p.status,
    ].map((v) => `"${String(v || "").replace(/"/g, '""')}"`).join(","));
  });
  return lines.join("\n");
}

export const TEMPLATE_DEPARTMENTS = ["CSE", "EEE", "BBA", "English", "Civil", "Mechanical", "Architecture"];
export const TEMPLATE_SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const TEMPLATE_BATCH_NUMBERS = [67, 68, 69, 70, 71, 72, 73, 74, 75];
export const TEMPLATE_STATUSES = ["active", "inactive", "graduated"];

// Batch series is fixed: CSE-67 ... CSE-75
export function batchOptionsFor() {
  return TEMPLATE_BATCH_NUMBERS.map((n) => `CSE-${n}`);
}

/**
 * Bulk-import template: fill-and-upload workbook with dropdown validations.
 * Columns match importStudentsExcel keys (email/phone/roll intentionally omitted —
 * email is auto-generated from Student ID on import).
 */
export async function studentTemplateExcel() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Students");
  ws.columns = [
    { header: "Student ID *", key: "studentId", width: 16 },
    { header: "Name *", key: "name", width: 30 },
    { header: "Department *", key: "department", width: 16 },
    { header: "Semester *", key: "semester", width: 12 },
    { header: "Batch *", key: "batch", width: 14 },
    { header: "Password", key: "password", width: 20 },
    { header: "Status", key: "status", width: 12 },
  ];
  const header = ws.getRow(1);
  header.font = { bold: true, color: "FFFFFFFF" };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
  header.alignment = { vertical: "middle", horizontal: "center" };

  // Hidden lists for dropdown validations
  const lists = wb.addWorksheet("Lists");
  lists.state = "hidden";
  lists.getColumn(1).values = ["Department", ...TEMPLATE_DEPARTMENTS];
  lists.getColumn(2).values = ["Semester", ...TEMPLATE_SEMESTERS];
  const allBatches = batchOptionsFor();
  lists.getColumn(3).values = ["Batch", ...allBatches];
  lists.getColumn(4).values = ["Status", ...TEMPLATE_STATUSES];

  const LAST_ROW = 500;
  for (let r = 2; r <= LAST_ROW; r++) {
    ws.getCell(`C${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`Lists!$A$2:$A$${TEMPLATE_DEPARTMENTS.length + 1}`] };
    ws.getCell(`D${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`Lists!$B$2:$B$${TEMPLATE_SEMESTERS.length + 1}`] };
    ws.getCell(`E${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`Lists!$C$2:$C$${allBatches.length + 1}`] };
    ws.getCell(`G${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`Lists!$D$2:$D$${TEMPLATE_STATUSES.length + 1}`] };
  }

  // One guide row (clearly marked, skipped on import if left as-is? No — user must delete it.
  // Instead explain via Instructions sheet so no stray rows get imported.)
  const guide = wb.addWorksheet("How to use");
  guide.columns = [{ header: "", key: "text", width: 110 }];
  [
    "Bulk Student Import — instructions",
    "",
    "1. Go to the 'Students' sheet and fill one student per row starting from row 2.",
    "2. Required columns (*): Student ID, Name, Department, Semester, Batch.",
    "3. Department, Semester, Batch and Status cells have dropdowns — pick from the list.",
    "   Batch is CSE-67 ... CSE-75 (pick from the dropdown).",
    "4. Password is optional. Left blank it becomes  Bu@1234  (institution default).",
    "5. Email is auto-generated from the Student ID — no Email column needed.",
    "6. Status defaults to 'active' when left blank.",
    "7. Do NOT edit the header row. Then upload the file via Students → Import.",
  ].forEach((line) => guide.addRow({ text: line }));
  guide.getRow(1).font = { bold: true, size: 14 };

  return wb.xlsx.writeBuffer();
}

export default { exportStudentsExcel, importStudentsExcel, exportReportExcel, exportReportCsv, studentTemplateExcel, batchOptionsFor, TEMPLATE_DEPARTMENTS, TEMPLATE_SEMESTERS, TEMPLATE_BATCH_NUMBERS, TEMPLATE_STATUSES };
