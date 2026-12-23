// Adds sample tasks to the shared guest list if it is empty. Run: npm run seed
import { db } from "../src/db.js";

const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const samples = [
  ["Submit operating systems lab report", "Include the scheduling graphs from lab 9.", "High", -1, "Pending"],
  ["Revise SQL joins", "Practise left, right and self joins.", "High", 1, "Pending"],
  ["Finish calculus problem set 6", "Questions 4 to 12.", "Medium", 2, "Pending"],
  ["Prepare English presentation", "Five slides on renewable energy.", "Medium", 4, "Pending"],
  ["Return library books", "Two books on data structures.", "Low", 6, "Pending"],
  ["Email group members about the project", "Agree on who writes which part.", "Medium", -2, "Done"],
  ["Print semester timetable", "", "Low", -3, "Done"],
];

const { count, error } = await db.from("tasks").select("id", { count: "exact", head: true }).is("user_id", null);
if (error) throw error;
if (count) console.log(`The guest list already has ${count} tasks. Nothing added.`);
else {
  const rows = samples.map(([title, description, priority, due, status]) => ({ title, description, priority, due_date: day(due), status }));
  const { error: insertError } = await db.from("tasks").insert(rows);
  if (insertError) throw insertError;
  console.log(`Added ${rows.length} sample tasks.`);
}
