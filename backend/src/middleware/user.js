import { db } from "../db.js";

// The visitor's own time zone decides what "today" means. The browser sends it.
function zoneOf(req) {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: req.headers["x-timezone"] || "Asia/Karachi" }).resolvedOptions().timeZone;
  } catch {
    return "Asia/Karachi";
  }
}

// No token: the visitor is a guest. A token that is wrong or expired: 401.
export async function findUser(req, res, next) {
  try {
    req.zone = zoneOf(req);
    const token = req.headers.authorization?.replace(/^Bearer /i, "");
    if (!token) {
      req.userId = null;
      return next();
    }
    const { data, error } = await db.auth.getUser(token);
    if (error && (!error.status || error.status >= 500)) throw error;
    if (error || !data.user) return res.status(401).json({ message: "Your sign-in has expired. Please sign in again." });
    req.userId = data.user.id;
    next();
  } catch (err) {
    next(err);
  }
}

// Courses, profile and sync belong to one student, so guests cannot use them.
export function needUser(req, res, next) {
  if (req.userId) return next();
  res.status(401).json({ message: "Sign in or create an account first." });
}
