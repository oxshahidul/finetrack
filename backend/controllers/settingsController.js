import Settings from "../models/Settings.js";
import { sendSuccess, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";

const ensureSingleton = async () => {
  let s = await Settings.findOne();
  if (!s) s = await Settings.create({});
  return s;
};

export const getSettings = wrapAsync(async (req, res) => {
  const s = await ensureSingleton();
  return sendSuccess(res, { settings: s }, "Settings fetched.");
});

export const updateSettings = wrapAsync(async (req, res) => {
  const s = await ensureSingleton();
  const body = req.body;
  const updatable = [
    "institutionName", "logo", "currency", "currencySymbol",
    "address", "contactEmail", "contactPhone", "theme", "academicYear",
  ];
  updatable.forEach((f) => {
    if (body[f] !== undefined) s[f] = body[f];
  });
  if (body.penaltyRules) {
    s.penaltyRules = { ...s.penaltyRules, ...body.penaltyRules };
  }
  await s.save();
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "settings_updated",
    entity: "Settings",
    entityId: s._id,
    details: { },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, { settings: s }, "Settings updated.");
});

export default { getSettings, updateSettings };
