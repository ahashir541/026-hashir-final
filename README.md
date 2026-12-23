# Student Task Tracker

Final term project, Web Technologies Lab. Syed Hashir Ali, roll number 2622-4CS-026. Option A.

A task tracker for students of any university. The homepage leads to every part. On the task page you can add, edit, finish and delete tasks, see how many are pending, search and filter.

**Live app:** https://task-tracker-026.vercel.app
**Live API:** https://task-tracker-api-026.vercel.app/api/tasks

## Features

**Tasks (exam option A)**
1. List, add, edit and delete tasks: title, description, priority, due date, status
2. One-click Done/Pending
3. Pending count
4. Search and filter by status, course or day

**Courses and papers**

5. University details and courses, each with its class times
6. Everything by course: assignments, quizzes, papers and projects
7. Weekly timetable
8. Marks, weights, and the marks still needed to reach a target; attendance
9. Upcoming papers with a countdown, topics, and one question a day about how ready you are
10. Deadlines from a university calendar link (Canvas, Moodle, Google Calendar), and from Google Classroom when a Google key is set on the server

**Routine**

11. Day and night timings for a vacation, exam weeks or a semester
12. Daily, weekly, monthly and whole-plan targets, with advice and a contact for each
13. Daily progress, a map of every day, and achievements

**Planning and focus**

14. Workload Horizon: the next ten days as hills; drag a task to another day
15. Priority matrix: do now, schedule, finish quickly, later
16. Tasks that repeat daily, weekly or monthly
17. Priority suggested by AI, with the reason; the student decides
18. Steps inside a task, and "How do I do this?" advice
19. Focus timer and a study plan for the time you have
20. Streak, twelve-week activity map, on-time rate and focus time

**Everywhere**

21. Assistant bar: type or say what to do, in English, Urdu, Hindi or Roman Urdu. It adds, edits, finishes and reopens tasks, opens pages and answers questions; a deletion always asks first
22. Assistant that answers from your own tasks, by text or voice
23. Reminders, and a calendar file with alarms
24. Installable on Android, iPhone and computer
25. Make it yours: colours, text size, spacing, first view and what the page shows
26. Undo, drag and drop, Ctrl+K commands, CSV export
27. Private accounts, or a shared guest list

- `frontend/`: Next.js. Talks only to the API.
- `backend/`: Node.js + Express REST API. The only part that connects to the database.
- Database: Supabase (PostgreSQL), tables in `backend/db/`.

## Run it

You need Node.js 22 or newer and a Supabase project.

1. In the Supabase SQL editor, run the files in `backend/db/` in order.
2. Start the API:
   ```
   cd backend
   npm install
   copy .env.example .env      (then fill in the Supabase values)
   npm run seed                (optional sample tasks)
   npm run dev                 http://localhost:5000
   ```
3. In a second terminal, start the frontend:
   ```
   cd frontend
   npm install
   copy .env.example .env.local
   npm run dev                 http://localhost:3000
   ```

Test every endpoint with `npm test` in `backend`.

## API

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/tasks` | 200 | 500 |
| GET | `/api/tasks/:id` | 200 | 404, 500 |
| POST | `/api/tasks` | 201 | 400, 500 |
| PUT or PATCH | `/api/tasks/:id` | 200 | 400, 404, 500 |
| DELETE | `/api/tasks/:id` | 200 | 404, 500 |

Example body: `{ "title": "Revise SQL joins", "description": "", "priority": "High", "dueDate": "2026-12-28", "status": "Pending" }`

Optional task fields: `steps` (list of `{ "text", "done" }`), `focusMinutes`, `kind`, `courseId`, `repeats`, `score`, `weight`, `readiness`. The database fills `completedAt`.

These need a login token, and answer 401 without one:

| Path | Methods | Holds |
|---|---|---|
| `/api/courses`, `/api/courses/:id` | GET, POST, PUT, PATCH, DELETE | Courses, class times, target, attendance |
| `/api/plans`, `/api/plans/:id` | GET, POST, PUT, DELETE | Routines |
| `/api/plans/:id/progress` | PUT | What was done on one day |
| `/api/profile` | GET, PUT | University details |
| `/api/sync`, `/api/sync/calendar`, `/api/sync/classroom` | POST, PUT, DELETE | Outside deadlines |

The assistant uses `POST /api/assistant`, `/command`, `/draft`, `/priority`, `/steps`, `/guide`, `/plan` and `/routine`.

Without a login token the API uses a shared guest list. `POST /api/auth/signup` and `/api/auth/login` return a token for a private list; a wrong or expired token gives 401.
