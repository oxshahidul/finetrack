import { PENALTY_TYPES } from "./index.js";

/**
 * Live preview of penalty outcome for the frontend (mirrors backend engine).
 * Reads from localStorage-cached settings.penaltyRules if present.
 */
export function computePreview(form, customPenalties = []) {
  const rulesJSON = localStorage.getItem("finetrack_rules");
  let rules = {
    chocolatePerClassMiss: 1,
    kacchiPerClassTestMiss: 1,
    duckPerAPlus: 2,
    moneyPerLabMiss: 2666.66,
    presentationFee: 200,
  };
  if (rulesJSON) {
    try { rules = { ...rules, ...JSON.parse(rulesJSON) }; } catch {}
  }

  const qty = Number(form.quantity) || 1;
  const result = { chocolate: 0, kacchi: 0, duck: 0, money: 0, presentationFee: 0, aPlusCount: 0, amount: 0 };

  let type = form.type;
  let customKind = form.customKind || "money";
  let customAmount = Number(form.amount) || 0;
  let customLabel = form.customPenalty || "";

  if (type === "custom" && form.customPenaltyId) {
    const cp = customPenalties.find((x) => x._id === form.customPenaltyId);
    if (cp) {
      customKind = cp.kind;
      customAmount = cp.defaultAmount || 0;
      customLabel = cp.name;
    }
  }

  switch (type) {
    case "class_miss":
      result.chocolate = rules.chocolatePerClassMiss * qty;
      break;
    case "class_test_miss":
      result.kacchi = rules.kacchiPerClassTestMiss * qty;
      break;
    case "a_plus":
      result.duck = rules.duckPerAPlus * qty;
      result.aPlusCount = qty;
      break;
    case "lab_miss":
      result.money = rules.moneyPerLabMiss * qty;
      result.amount = rules.moneyPerLabMiss * qty;
      break;
    case "presentation_fee":
      result.presentationFee = rules.presentationFee * qty;
      result.amount = rules.presentationFee * qty;
      break;
    case "custom":
      switch (customKind) {
        case "chocolate": result.chocolate = qty; break;
        case "kacchi": result.kacchi = qty; break;
        case "duck": result.duck = qty; break;
        case "a_plus": result.duck = rules.duckPerAPlus * qty; result.aPlusCount = qty; break;
        case "presentation_fee":
          result.presentationFee = (customAmount || rules.presentationFee) * qty;
          result.amount = result.presentationFee;
          break;
        case "money":
        default:
          result.money = customAmount * qty;
          result.amount = customAmount * qty;
          break;
      }
      break;
    default:
      break;
  }

  result.amount = Number((result.money + result.presentationFee).toFixed(2));
  return result;
}

export default computePreview;
