import { authClient } from "../db.js";
import { check, loginBody, refreshBody, signupBody } from "../validation.js";

const answer = ({ user, session }) => ({
  user: { name: user.user_metadata.full_name || user.email, email: user.email },
  accessToken: session.access_token,
  refreshToken: session.refresh_token,
});
const isServerFault = (error) => !error.status || error.status >= 500;

// POST /api/auth/signup
export async function signup(req, res, next) {
  try {
    const body = check(signupBody, req, res);
    if (!body) return;
    const { data, error } = await authClient().auth.signUp({ email: body.email, password: body.password, options: { data: { full_name: body.name } } });
    if (error?.code === "user_already_exists") return res.status(409).json({ message: "This email already has an account. Sign in instead." });
    if (error && isServerFault(error)) throw error;
    if (error) return res.status(error.status === 429 ? 429 : 400).json({ message: error.message });
    if (!data.session) return res.status(409).json({ message: "This email already has an account. Sign in instead." });
    res.status(201).json(answer(data));
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const body = check(loginBody, req, res);
    if (!body) return;
    const { data, error } = await authClient().auth.signInWithPassword(body);
    if (error && isServerFault(error)) throw error;
    if (error) return res.status(error.status === 429 ? 429 : 401).json({ message: error.status === 429 ? "Too many tries. Wait a minute." : "Wrong email or password" });
    res.json(answer(data));
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh: a new token when the old one runs out after an hour
export async function refresh(req, res, next) {
  try {
    const body = check(refreshBody, req, res);
    if (!body) return;
    const { data, error } = await authClient().auth.refreshSession({ refresh_token: body.refreshToken });
    if (error && isServerFault(error)) throw error;
    if (error || !data.session) return res.status(401).json({ message: "Please sign in again" });
    res.json(answer(data));
  } catch (err) {
    next(err);
  }
}
