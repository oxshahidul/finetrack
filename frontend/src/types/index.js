// Shared TypeScript-style JSDoc types (kept as plain JS for Vite simplicity)

/**
 * @typedef {Object} User
 * @property {string} _id
 * @property {string} name
 * @property {string} email
 * @property {string} [phone]
 * @property {string} [photo]
 * @property {string} role - 'teacher' | 'admin' | 'student'
 * @property {string} [department]
 * @property {number} [semester]
 * @property {string} [batch]
 * @property {string} [designation]
 */

/**
 * @typedef {Object} Student
 * @property {string} _id
 * @property {string} name
 * @property {string} studentId
 * @property {string} email
 * @property {string} [phone]
 * @property {string} [photo]
 * @property {string} department
 * @property {number} semester
 * @property {string} batch
 * @property {string} [rollNumber]
 * @property {string} status
 * @property {{chocolate:number, kacchi:number, duck:number, money:number, presentationFee:number, aPlusCount:number, totalDue:number, totalPaid:number}} summary
 */

/**
 * @typedef {Object} Penalty
 * @property {string} _id
 * @property {string|{name:string,studentId:string}} student
 * @property {string} type
 * @property {string} [customPenalty]
 * @property {string} [subject]
 * @property {string} [course]
 * @property {number} semester
 * @property {string} batch
 * @property {string} department
 * @property {string} [reason]
 * @property {string} [remarks]
 * @property {string|Date} date
 * @property {number} quantity
 * @property {number} chocolate
 * @property {number} kacchi
 * @property {number} duck
 * @property {number} money
 * @property {number} presentationFee
 * @property {number} aPlusCount
 * @property {number} amount
 * @property {string} status - 'pending'|'partial'|'paid'
 * @property {number} paidAmount
 * @property {number} dueAmount
 * @property {string} teacherName
 */

/**
 * @typedef {Object} Payment
 * @property {string} _id
 * @property {string|{name:string,studentId:string}} student
 * @property {string} [penalty]
 * @property {string} receiptNo
 * @property {number} amount
 * @property {string} method
 * @property {string} paymentType
 * @property {string} [transactionId]
 * @property {string|Date} paymentDate
 * @property {string} teacherName
 */

export const Types = {};
export default Types;
