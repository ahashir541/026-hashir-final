import { db } from "../db.js";

// No token: the visitor is a guest. A token that is wrong or expired: 401.
export async function findUser(req, res, next) {
  try {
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
