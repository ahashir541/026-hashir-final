import { z } from "zod";

const oneOf = (values, name) => z.enum(values, { error: `${name} must be ${values.join(", ")}` });

const percent = (name) => z.number({ error: `${name} must be a number` }).min(0, `${name} cannot be under 0`).max(100, `${name} cannot be over 100`);
const count = (name) => z.int({ error: `${name} must be a whole number` }).min(0, `${name} cannot be under 0`).max(1000, `${name} is too large`);

const fields = {
  title: z.string({ error: "Title is required" }).trim().min(1, "Title is required").max(120, "Title can be at most 120 characters"),
  description: z.string({ error: "Description must be text" }).trim().max(1000, "Description can be at most 1000 characters").optional(),
  priority: oneOf(["Low", "Medium", "High"], "Priority"),
  dueDate: z.iso.date({ error: "Due date must be a real date like 2026-12-31" }),
  status: oneOf(["Pending", "Done"], "Status").optional(),
  // Extra fields, never required
  kind: oneOf(["Assignment", "Quiz", "Paper", "Project", "Other"], "Kind").optional(),
  courseId: z.uuid({ error: "Course not found" }).nullable().optional(),
  readiness: z.int({ error: "Readiness must be a whole number" }).min(0, "Readiness starts at 0").max(100, "Readiness ends at 100").optional(),
  repeats: oneOf(["Never", "Daily", "Weekly", "Monthly"], "Repeats").optional(),
  score: percent("Marks").nullable().optional(),
  weight: percent("Weight").nullable().optional(),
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

const short = (name, max) => z.string({ error: `${name} must be text` }).trim().max(max, `${name} can be at most ${max} characters`).default("");
export const courseBody = z.object({
  name: z.string({ error: "Course name is required" }).trim().min(1, "Course name is required").max(120, "Course name can be at most 120 characters"),
  code: short("Code", 30),
  teacher: short("Teacher", 80),
  color: oneOf(["sky", "coral", "lime", "violet", "amber", "pink"], "Colour").default("sky"),
  meetings: z.array(z.object({
    day: z.int({ error: "Choose a day" }).min(1).max(7), // 1 is Monday
    start: z.iso.time({ precision: -1, error: "Choose a start time" }),
    end: z.iso.time({ precision: -1, error: "Choose an end time" }),
    room: short("Room", 40),
  }).refine((m) => m.end > m.start, "A class must end after it starts"), { error: "Class times must be a list" }).max(14, "A course can have at most 14 class times").optional(),
  target: percent("Target").int("Target must be a whole number").nullable().optional(),
  attended: count("Attended").optional(),
  missed: count("Missed").optional(),
});
export const profileBody = z.object({ university: short("University", 120), program: short("Program", 120), semester: short("Semester", 40) });
export const calendarBody = z.object({ url: z.string({ error: "Paste the calendar link" }).trim().min(1, "Paste the calendar link").max(2000, "The link is too long") });
export const classroomBody = z.object({ code: z.string({ error: "Google did not send a code" }).min(1, "Google did not send a code").max(2000) });

export const partialCourse = courseBody.pick({ attended: true, missed: true, target: true }).refine((c) => Object.keys(c).length > 0, "Send at least one field to change");

const clock = z.iso.time({ precision: -1, error: "Choose a time" });
export const planInput = z.object({
  name: z.string({ error: "Name the plan" }).trim().min(1, "Name the plan").max(80, "The name can be at most 80 characters"),
  startDate: z.iso.date({ error: "Choose a real start date" }),
  endDate: z.iso.date({ error: "Choose a real end date" }),
  // A block may pass midnight, for example sleep from 23:00 to 07:00.
  blocks: z.array(z.object({ id: z.uuid(), start: clock, end: clock, text: z.string().trim().min(1, "Write what happens in each time slot").max(120) }), { error: "The timings must be a list" }).max(30, "A day can have at most 30 slots"),
  goals: z.array(z.object({
    id: z.uuid(),
    text: z.string().trim().min(1, "Write each target").max(160),
    period: oneOf(["Daily", "Weekly", "Monthly", "Whole plan"], "Period"),
    amount: z.number({ error: "Each target needs a number" }).positive("A target must be above 0").max(100000),
    unit: short("Unit", 20),
    how: short("The advice", 600),
    contact: short("Contact", 120),
  }), { error: "The targets must be a list" }).max(30, "A plan can have at most 30 targets"),
}).refine((p) => p.endDate >= p.startDate, { path: ["endDate"], error: "The plan must end after it starts" }).refine((p) => Date.parse(p.endDate) - Date.parse(p.startDate) <= 366 * 864e5, { path: ["endDate"], error: "A plan can be at most one year long" });
export const progressBody = z.object({ item: z.uuid(), day: z.iso.date(), amount: z.number().min(0).max(100000) });

/** Checks a request body. On failure it answers 400 and returns null. */
export function check(schema, req, res) {
  const result = schema.safeParse(req.body ?? {});
  if (result.success) return result.data;
  const errors = {};
  for (const issue of result.error.issues) errors[issue.path[0] ?? "body"] ??= issue.message;
  res.status(400).json({ message: Object.values(errors).join(". "), errors });
  return null;
}
