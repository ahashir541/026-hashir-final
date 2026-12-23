# Student Task Tracker

Final term project, Web Technologies Lab. Syed Hashir Ali, roll number 026. Option A.

Students add, edit, finish and delete tasks, see how many are pending, search and filter, and ask an assistant by text or voice.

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

Without a login token the API uses a shared guest list. `POST /api/auth/signup` and `/api/auth/login` return a token for a private list; a wrong or expired token gives 401.
