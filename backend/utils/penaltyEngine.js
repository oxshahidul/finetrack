import Settings from "../models/Settings.js";

/**
 * Computes penalty outcomes based on type, quantity and active rules.
 *
 * @param {Object} params
 * @param {String} params.type - class_miss | class_test_miss | a_plus | lab_miss | presentation_fee | custom
 * @param {Number} params.quantity - number of occurrences
 * @param {String} [params.customKind] - for custom penalties: money|chocolate|kacchi|duck|a_plus|presentation_fee
 * @param {Number} [params.customAmount] - for money-based custom penalties
 * @param {Object} [rules] - penaltyRules from Settings
 * @returns {Object} computed outcomes {chocolate,kacchi,duck,money,presentationFee,aPlusCount,amount}
 */
export function computePenalty(params, rules) {
  const fallbackRules = {
    chocolatePerClassMiss: 1,
    kacchiPerClassTestMiss: 1,
    duckPerAPlus: 2,
    moneyPerLabMiss: 2666.66,
    presentationFee: 200,
  };
  const r = rules || fallbackRules;
  const qty = Number(params.quantity) || 1;
  const result = {
    chocolate: 0,
    kacchi: 0,
    duck: 0,
    money: 0,
    presentationFee: 0,
    aPlusCount: 0,
    amount: 0,
  };

  switch (params.type) {
    case "class_miss":
      result.chocolate = r.chocolatePerClassMiss * qty;
      break;
    case "class_test_miss":
      result.kacchi = r.kacchiPerClassTestMiss * qty;
      break;
    case "a_plus":
      result.duck = r.duckPerAPlus * qty;
      result.aPlusCount = qty;
      break;
    case "lab_miss":
      result.money = r.moneyPerLabMiss * qty;
      result.amount = r.moneyPerLabMiss * qty;
      break;
    case "presentation_fee":
      result.presentationFee = r.presentationFee * qty;
      result.amount = r.presentationFee * qty;
      break;
    case "custom": {
      const kind = params.customKind || "money";
      const amt = Number(params.customAmount) || 0;
      switch (kind) {
        case "chocolate":
          result.chocolate = qty;
          break;
        case "kacchi":
          result.kacchi = qty;
          break;
        case "duck":
          result.duck = qty;
          break;
        case "a_plus":
          result.duck = r.duckPerAPlus * qty;
          result.aPlusCount = qty;
          break;
        case "presentation_fee":
          result.presentationFee = (amt || r.presentationFee) * qty;
          result.amount = result.presentationFee;
          break;
        case "money":
        default:
          result.money = amt * qty;
          result.amount = amt * qty;
          break;
      }
      break;
    }
    default:
      break;
  }

  // total money value combines money + presentationFee
  result.amount = Number((result.money + result.presentationFee).toFixed(2));
  return result;
}

export async function getActiveRules() {
  const settings = await Settings.findOne() || {};
  return settings.penaltyRules || {
    chocolatePerClassMiss: 1,
    kacchiPerClassTestMiss: 1,
    duckPerAPlus: 2,
    moneyPerLabMiss: 2666.66,
    presentationFee: 200,
  };
}

export default computePenalty;
