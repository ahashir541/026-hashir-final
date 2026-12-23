# Student Task Tracker

Final term project, Web Technologies Lab. Syed Hashir Ali, roll number 026. Option A.

Students add, edit, finish and delete tasks, see how many are pending, search and filter, and ask an assistant by text or voice.

**Live app:** https://task-tracker-026.vercel.app
**Live API:** https://task-tracker-api-026.vercel.app/api/tasks

## Features

1. List, add, edit and delete tasks, with checks before saving and a confirmation before deleting
2. One-click Done/Pending
3. Pending count
4. Search and status filter
5. Drag cards between Pending and Done
6. Workload Horizon: the next ten days drawn as hills, higher for a heavier day
7. Drag a task to a new day in the Horizon
8. Undo for status and day changes
9. Seven-day strip that filters by day
10. Steps inside a task, with AI suggestions
11. Focus timer that saves the minutes on the task
12. Study plan for the time you have
13. Daily streak
14. Twelve-week activity map, on-time rate and focus time per task
15. One sentence, typed or spoken, fills the form
16. Assistant that answers from your own tasks, by text or voice
17. Commands on Ctrl+K, N to add, / to search
18. CSV export
19. Private accounts, or a shared guest list
20. Four colour schemes in light and dark

- `frontend/`: Next.js. Talks only to the API.
- `backend/`: Node.js + Express REST API. The only part that connects to the database.
- Database: Supabase (PostgreSQL), table in `backend/db/`.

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

Optional fields: `steps` (list of `{ "text", "done" }`) and `focusMinutes`. The database fills `completedAt`.

The assistant uses `POST /api/assistant`, `/draft`, `/steps` and `/plan`.

Without a login token the API uses a shared guest list. `POST /api/auth/signup` and `/api/auth/login` return a token for a private list; a wrong or expired token gives 401.
