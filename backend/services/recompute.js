import Student from "../models/Student.js";
import Penalty from "../models/Penalty.js";
import Payment from "../models/Payment.js";

/**
 * Recomputes the student's aggregate summary and each penalty's payment status.
 * Call this after any change to penalties or payments for a student.
 */
export async function recomputeStudent(studentId) {
  const penalties = await Penalty.find({ student: studentId, isActive: true }).lean();
  const payments = await Payment.find({ student: studentId }).lean();

  let chocolate = 0,
    kacchi = 0,
    duck = 0,
    money = 0,
    presentationFee = 0,
    aPlusCount = 0,
    totalDue = 0,
    totalPaid = 0;

  for (const p of penalties) {
    chocolate += p.chocolate || 0;
    kacchi += p.kacchi || 0;
    duck += p.duck || 0;
    money += p.money || 0;
    presentationFee += p.presentationFee || 0;
    aPlusCount += p.aPlusCount || 0;

    const paid = payments
      .filter((pay) => pay.penalty && pay.penalty.toString() === p._id.toString())
      .reduce((s, pay) => s + pay.amount, 0);

    const due = Math.max(0, p.amount - paid);
    totalPaid += paid;
    totalDue += due;

    let status = "pending";
    if (paid <= 0) status = "pending";
    else if (paid >= p.amount) status = "paid";
    else status = "partial";

    if (p.paidAmount !== paid || p.dueAmount !== due || p.status !== status) {
      await Penalty.updateOne({ _id: p._id }, { paidAmount: paid, dueAmount: due, status });
    }
  }

  // If no per-penalty linkage (legacy), compute due from total amount minus total paid
  if (payments.some((p) => !p.penalty)) {
    const unlinkedPaid = payments
      .filter((p) => !p.penalty)
      .reduce((s, p) => s + p.amount, 0);
    totalPaid += unlinkedPaid;
    // subtract unlinked payment from totalDue
    totalDue = Math.max(0, totalDue - unlinkedPaid);
  }

  await Student.updateOne(
    { _id: studentId },
    {
      $set: {
        "summary.chocolate": chocolate,
        "summary.kacchi": kacchi,
        "summary.duck": duck,
        "summary.money": Number((money + presentationFee).toFixed(2)),
        "summary.presentationFee": presentationFee,
        "summary.aPlusCount": aPlusCount,
        "summary.totalDue": Number(totalDue.toFixed(2)),
        "summary.totalPaid": Number(totalPaid.toFixed(2)),
      },
    }
  );

  return {
    chocolate,
    kacchi,
    duck,
    money: Number((money + presentationFee).toFixed(2)),
    presentationFee,
    aPlusCount,
    totalDue: Number(totalDue.toFixed(2)),
    totalPaid: Number(totalPaid.toFixed(2)),
  };
}

export default recomputeStudent;
