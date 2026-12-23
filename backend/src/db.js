import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";

const options = { auth: { persistSession: false, autoRefreshToken: false } };

// The API's own connection to the database.
export const db = createClient(config.supabaseUrl, config.supabaseSecretKey, options);

// A fresh client for each sign-in, so one user's session is never shared with another.
export const authClient = () => createClient(config.supabaseUrl, config.supabasePublishableKey, options);
