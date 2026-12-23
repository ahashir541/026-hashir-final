import { z } from "zod";

const oneOf = (values, name) => z.enum(values, { error: `${name} must be ${values.join(", ")}` });

const fields = {
  title: z.string({ error: "Title is required" }).trim().min(1, "Title is required").max(120, "Title can be at most 120 characters"),
  description: z.string({ error: "Description must be text" }).trim().max(1000, "Description can be at most 1000 characters").optional(),
  priority: oneOf(["Low", "Medium", "High"], "Priority"),
  dueDate: z.iso.date({ error: "Due date must be a real date like 2026-12-31" }),
  status: oneOf(["Pending", "Done"], "Status").optional(),
  // Extra fields, never required
  steps: z.array(z.object({
    text: z.string({ error: "Each step needs text" }).trim().min(1, "Each step needs text").max(200, "A step can be at most 200 characters"),
    done: z.boolean({ error: "Step done must be true or false" }),
  }), { error: "Steps must be a list" }).max(20, "A task can have at most 20 steps").optional(),
  focusMinutes: z.int({ error: "Focus minutes must be a whole number" }).min(0, "Focus minutes cannot be negative").max(100000, "Focus minutes is too large").optional(),
};

// POST and PUT need the whole task. PATCH may change only some fields.
export const fullTask = z.object(fields);
export const partialTask = fullTask.partial().refine((task) => Object.keys(task).length > 0, "Send at least one field to change");

const email = z.email({ error: "Enter a valid email address" });
export const loginBody = z.object({ email, password: z.string({ error: "Password is required" }).min(1, "Password is required") });
export const signupBody = z.object({
  name: z.string({ error: "Name is required" }).trim().min(2, "Name needs at least 2 characters").max(80, "Name can be at most 80 characters"),
  email,
  password: z.string({ error: "Password is required" }).min(8, "Password needs at least 8 characters").max(72, "Password can be at most 72 characters"),
});
export const refreshBody = z.object({ refreshToken: z.string({ error: "Refresh token is required" }).min(1, "Refresh token is required") });

/** Checks a request body. On failure it answers 400 and returns null. */
export function check(schema, req, res) {
  const result = schema.safeParse(req.body ?? {});
  if (result.success) return result.data;
  const errors = {};
  for (const issue of result.error.issues) errors[issue.path[0] ?? "body"] ??= issue.message;
  res.status(400).json({ message: Object.values(errors).join(". "), errors });
  return null;
}
