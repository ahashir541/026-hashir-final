import "dotenv/config";

// Every setting and secret comes from environment variables (.env on this PC, the hosting dashboard online).
const { env } = process;

export const config = {
  port: Number(env.PORT) || 5000,
  frontendUrls: (env.FRONTEND_URL || "http://localhost:3000").split(",").map((url) => url.trim().replace(/\/$/, "")),
  supabaseUrl: env.SUPABASE_URL,
  supabaseSecretKey: env.SUPABASE_SECRET_KEY,
  supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY,
  // Google Classroom is optional. Without these two values the other features still work.
  googleClientId: env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: env.GOOGLE_CLIENT_SECRET || "",
  googleTokenUrl: env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token",
  classroomUrl: env.CLASSROOM_URL || "https://classroom.googleapis.com",
  aiKey: env.AI_API_KEY,
  aiUrl: env.AI_BASE_URL || "https://api.groq.com/openai/v1",
  aiModels: (env.AI_MODEL || "openai/gpt-oss-20b,openai/gpt-oss-120b").split(",").map((model) => model.trim()),
};

for (const name of ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SUPABASE_PUBLISHABLE_KEY"]) {
  if (!env[name]) throw new Error(`${name} is missing. Copy .env.example to .env and fill it in.`);
}
