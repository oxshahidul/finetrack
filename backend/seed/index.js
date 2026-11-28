import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import connectDB from "../config/db.js";
import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";
import Penalty from "../models/Penalty.js";
import Payment from "../models/Payment.js";
import Notice from "../models/Notice.js";
import Settings from "../models/Settings.js";
import CustomPenalty from "../models/CustomPenalty.js";
import ActivityLog from "../models/ActivityLog.js";
import Master from "../models/Master.js";
import { computePenalty } from "../utils/penaltyEngine.js";
import { recomputeStudent } from "../services/recompute.js";
import { generateReceiptNo } from "../utils/jwt.js";

const DEPARTMENTS = ["CSE", "EEE", "BBA", "English", "Civil"];
const BATCHES = ["2022", "2023", "2024"];
const TEACHER_NAMES = ["Dr. Rahman", "Prof. Ahmed", "Ms. Sharmin", "Mr. Karim"];
const STUDENT_FIRST = ["Rifat", "Tanvir", "Sadia", "Nusrat", "Mahin", "Ayesha", "Sajid", "Tania", "Shanto", "Mim", "Hasib", "Rakib", "Sabbir", "Nadia", "Farhan", "Sumaiya", "Rifat", "Lamia", "Galib", "Priya"];

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

async function seed() {
  await connectDB();
  console.log("[Seed] Cleaning existing data...");
  await Promise.all([
    Teacher.deleteMany({}),
    Student.deleteMany({}),
    Penalty.deleteMany({}),
    Payment.deleteMany({}),
    Notice.deleteMany({}),
    CustomPenalty.deleteMany({}),
    ActivityLog.deleteMany({}).catch(() => {}),
    Master.deleteMany({}),
    Settings.deleteMany({}),
  ]);

  // Settings
  await Settings.create({
    institutionName: "FineTrack Academy",
    currency: "BDT",
    currencySymbol: "৳",
    address: "123 Education Road, Dhaka, Bangladesh",
    contactEmail: "info@finetrack.edu",
    contactPhone: "+880 1700-000000",
    theme: "light",
    academicYear: "2025-2026",
    penaltyRules: {
      chocolatePerClassMiss: 1,
      kacchiPerClassTestMiss: 1,
      duckPerAPlus: 2,
      moneyPerLabMiss: 2666.66,
      presentationFee: 200,
    },
  });

  // Admin / Teacher accounts
  const admin = await Teacher.create({
    name: "System Admin",
    email: "admin@finetrack.edu",
    password: "Admin@123",
    phone: "+8801700000000",
    department: "Administration",
    designation: "Administrator",
    role: "admin",
    isActive: true,
  });

  const teachers = [admin];
  for (const name of TEACHER_NAMES) {
    const t = await Teacher.create({
      name,
      email: `${name.toLowerCase().replace(/[^a-z]/g, ".")}@finetrack.edu`,
      password: "Teacher@123",
      department: pick(DEPARTMENTS),
      designation: "Senior Lecturer",
      role: "teacher",
      isActive: true,
    });
    teachers.push(t);
  }

  // Custom penalties
  const customs = [
    { name: "Late Submission", kind: "money", defaultAmount: 100 },
    { name: "Late Payment", kind: "money", defaultAmount: 50 },
    { name: "Assignment Missing", kind: "money", defaultAmount: 200 },
    { name: "Dress Code Violation", kind: "money", defaultAmount: 150 },
    { name: "Other", kind: "money", defaultAmount: 100 },
  ];
  for (const c of customs) {
    await CustomPenalty.create({ ...c, createdBy: admin._id });
  }

  // Master dropdown data (departments, semesters, batches — subjects are added by admin only)
  const masterDepts = ["CSE", "EEE", "BBA", "English", "Civil", "Mechanical", "Architecture"];
  const masterDocs = [
    ...masterDepts.map((d, i) => ({ type: "department", value: d, sortOrder: i })),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ type: "semester", value: String(n), sortOrder: n })),
    ...[67, 68, 69, 70, 71, 72, 73, 74, 75].map((n) => ({ type: "batch", value: `CSE-${n}`, department: "CSE", sortOrder: n })),
  ];
  await Master.insertMany(masterDocs);

  // Students
  const students = [];
  for (let i = 0; i < 60; i++) {
    const first = pick(STUDENT_FIRST);
    const last = pick(["Islam", "Haque", "Khan", "Akter", "Chowdhury", "Rahman", "Begum"]);
    const name = `${first} ${last}`;
    const dept = pick(DEPARTMENTS);
    const sem = rand(8) + 1;
    const batch = pick(BATCHES);
    const studentId = `${batch}${String(i + 1).padStart(4, "0")}`;
    const s = await Student.create({
      name,
      studentId,
      email: `${first.toLowerCase()}.${studentId.toLowerCase()}@student.finetrack.edu`,
      password: "Student@123",
      phone: `+88017${String(10000000 + i).padStart(8, "0")}`,
      department: dept,
      semester: sem,
      batch,
      rollNumber: String(i + 1).padStart(3, "0"),
      status: Math.random() > 0.1 ? "active" : "inactive",
    });
    students.push(s);
  }

  // Fixed demo student — guaranteed login from the docs (random data above may not include it,
  // and the random loop can even generate a colliding studentId, so remove conflicts first).
  await Student.deleteOne({
    $or: [{ studentId: "20220001" }, { email: "rifat.20220001@student.finetrack.edu" }],
  });
  const demoStudent = await Student.create({
    name: "Rifat Islam",
    studentId: "20220001",
    email: "rifat.20220001@student.finetrack.edu",
    password: "Student@123",
    phone: "+8801700000001",
    department: "CSE",
    semester: 3,
    batch: "2022",
    rollNumber: "001",
    status: "active",
  });
  students.push(demoStudent);

  // Penalties (random)
  const penaltyTypes = ["class_miss", "class_test_miss", "a_plus", "lab_miss", "presentation_fee", "custom"];
  const settings = await Settings.findOne();
  const customPenalties = await CustomPenalty.find({}).lean();
  for (const s of students) {
    const count = rand(6) + 1;
    for (let k = 0; k < count; k++) {
      const type = pick(penaltyTypes);
      const teacher = pick(teachers);
      const qty = rand(3) + 1;
      let extra = {};
      if (type === "custom") {
        const cp = pick(customPenalties);
        extra = { customPenalty: cp.name, customKind: cp.kind, customAmount: cp.defaultAmount };
      }
      const computed = computePenalty({ type, quantity: qty, ...extra }, settings.penaltyRules);
      const date = new Date();
      date.setDate(date.getDate() - rand(60));
      await Penalty.create({
        student: s._id,
        assignedBy: teacher._id,
        teacherName: teacher.name,
        type,
        subject: pick(["Math", "Physics", "Programming", "DBMS", "Statistics", "English"]),
        course: pick(["CSE-101", "CSE-201", "MAT-101", "ENG-101", "EEE-201"]),
        semester: s.semester,
        batch: s.batch,
        department: s.department,
        reason: pick(["Missed class", "Missed test", "Achieved A+", "Missed lab", "Presentation event", "Late submission"]),
        date,
        quantity: qty,
        ...computed,
        dueAmount: computed.amount,
      });
    }
    await recomputeStudent(s._id);
  }

  // Payments
  for (const s of students) {
    const penalties = await Penalty.find({ student: s._id, amount: { $gt: 0 } }).lean();
    for (const p of penalties) {
      if (Math.random() > 0.55) {
        const full = Math.random() > 0.3;
        const amount = full ? p.amount : Math.round(p.amount * 0.5 * 100) / 100;
        if (amount <= 0) continue;
        const teacher = pick(teachers);
        const date = new Date();
        date.setDate(date.getDate() - rand(30));
        await Payment.create({
          student: s._id,
          penalty: p._id,
          receivedBy: teacher._id,
          teacherName: teacher.name,
          amount,
          paymentType: full ? "full" : "partial",
          method: pick(["cash", "bkash", "nagad", "rocket", "bank"]),
          transactionId: Math.random().toString(36).slice(2, 12).toUpperCase(),
          paymentDate: date,
          receiptNo: generateReceiptNo(),
        });
      }
    }
    await recomputeStudent(s._id);
  }

  // Notices
  await Notice.create({
    title: "Welcome to FineTrack Academy",
    body: "All students are requested to check their penalty dashboard regularly.",
    type: "announcement",
    audience: "all",
    sentBy: admin._id,
    isPinned: true,
  });
  await Notice.create({
    title: "Mid-term Presentation Schedule",
    body: "Mid-term presentations will begin next week. Please prepare your slides.",
    type: "announcement",
    audience: "all",
    sentBy: admin._id,
  });

  console.log("[Seed] Done!");
  console.log("  Admin login:    admin@finetrack.edu / Admin@123");
  console.log("  Teacher login:  dr.rahman@finetrack.edu / Teacher@123");
  console.log("  Student login:  rifat.20220001@student.finetrack.edu / Student@123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("[Seed] Error:", err);
  process.exit(1);
});
