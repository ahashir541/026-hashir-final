# Software Requirements Specification: Student Task Tracker

Prepared by Syed Hashir Ali, roll number 026. Course: Web Technologies Lab, Final Term Fall 2026. Date: 23 December 2026.

## 1. Introduction
**Problem.** Build a full-stack web app with a frontend, a separate REST API and a cloud database that can create, read, update and delete records (exam option A, Student Task Tracker).
**Scope.** Tasks with a title, description, priority, due date and status; one-click Done/Pending; pending count; search and status filter; accounts; an assistant by text and voice; courses, papers, marks, attendance and routines; deadlines from a university calendar. Not included: file uploads, shared groups, email reminders.

## 2. Overall description
**Users.** A guest uses one shared list without signing in. A signed-in student has a private list, courses and routines.
**Technology.** Next.js frontend, Node.js + Express backend, Supabase (PostgreSQL) database, Vercel hosting. The frontend talks only to the Express API. Only the API connects to the database.

## 3. Functional requirements
| ID | Requirement | Accepted when |
|---|---|---|
| FR-1 | List all tasks from the API | Every task in the database is shown |
| FR-2 | Add a task | A valid task is saved and appears; invalid fields show a message before sending |
| FR-3 | Edit a task | The form opens filled in and saves the changes |
| FR-4 | Delete a task | It is removed only after a confirmation |
| FR-5 | Mark Done/Pending with one click | The status changes in the database |
| FR-6 | Show the number of pending tasks | The number changes with every update |
| FR-7 | Search by text and filter by status | Only matching tasks are shown |
| FR-8 | Loading and error states | "Loading…" shows while waiting; a failed call shows a message and Try again |
| FR-9 | Account through the API | A signed-in student sees only their own tasks |
| FR-10 | Drag a task between Pending and Done | Same result as the button |
| FR-11 | Say or type what to do in one sentence | Tasks are added, changed or finished, with Undo; without a day the form opens; a deletion asks first; nothing changes when no task matches |
| FR-12 | Ask the assistant about tasks by text or voice | The answer uses the student's own tasks |
| FR-13 | Show the workload of the next ten days as a landscape | The heaviest day is named; dragging a task to another day saves the new date |
| FR-14 | Undo a status or day change | The old value is saved again |
| FR-15 | Split a task into steps, with AI suggestions | Steps are saved only after the student presses Save |
| FR-16 | Focus timer | Worked minutes are added to the task, also when the page is left early |
| FR-17 | Study plan for the time available | The total never passes the chosen time; the soonest task comes first |
| FR-18 | Progress view | Streak, activity map, on-time rate and focus time come from saved tasks |
| FR-19 | Keyboard commands | Ctrl+K, N and / work without a mouse |
| FR-20 | Export the shown tasks as CSV | The file opens in a spreadsheet |
| FR-21 | University details and courses with class times | They are saved for the student and shown as a timetable |
| FR-22 | Show assignments, quizzes, papers and projects by course | Every dated task of a course is in its row |
| FR-23 | Papers with countdown, topics and a daily question | The answer is saved and asked once a day |
| FR-24 | Import deadlines from a calendar link or Google Classroom | Checking again adds no doubles. Classroom needs a Google key on the server |
| FR-25 | Marks, target and attendance | The average and the marks still needed are worked out from saved marks |
| FR-26 | Repeating tasks | Finishing one creates the next with the right date |
| FR-27 | Priority matrix | Each pending task is in exactly one of four boxes |
| FR-28 | Routine with timings and targets | Progress is saved per day; days outside the plan are refused |
| FR-29 | Reminders and a calendar file | Overdue tasks and tasks due soon are listed; the file has an alarm for each |
| FR-31 | Suggested priority | A priority and its reason appear after the title and day are filled in; the student's choice changes only when they press Use |
| FR-30 | Personal look, and installing the app | Choices stay after a reload; the browser offers to install |

## 4. Non-functional requirements
Security: keys only in `.env`; validation on the server; the database refuses direct browser access. Usability: works from 320px wide, and by keyboard. Contrast at least 4.5:1 for body text. Reliability: tasks still work when the AI service does not.

## 5. Database: `tasks`
| Column | Type | Rule |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | Owner; empty for the shared guest list |
| title | text | Required, 1 to 120 characters |
| description | text | Up to 1000 characters |
| priority | text | Low, Medium or High |
| due_date | date | Required |
| status | text | Pending or Done |
| steps | jsonb | List of steps, each with text and done |
| focus_minutes | integer | 0 or more |
| completed_at | timestamptz | Set by the database when the status becomes Done |
| kind | text | Assignment, Quiz, Paper or Project |
| course_id | uuid | Course of the same student, or empty |
| repeats | text | Never, Daily, Weekly or Monthly |
| score, weight | numeric | 0 to 100, or empty |
| readiness | integer | 0 to 100, for papers |
| source, external_id, link | text | Set for imported deadlines |
| created_at, updated_at | timestamptz | Set automatically |

Other tables: `student_profiles` (university details), `courses` (name, class times, target, attendance), `plans` (dates, timings, targets), `plan_progress` (one row per item and day).

## 6. API
| Method | Path | Success | Errors |
|---|---|---|---|
| GET | /api/tasks | 200 | 401, 500 |
| GET | /api/tasks/:id | 200 | 401, 404, 500 |
| POST | /api/tasks | 201 | 400, 401, 500 |
| PUT, PATCH | /api/tasks/:id | 200 | 400, 401, 404, 500 |
| DELETE | /api/tasks/:id | 200 | 401, 404, 500 |
| POST | /api/auth/signup, /login, /refresh | 201, 200 | 400, 401, 409, 500 |
| POST | /api/assistant, and /command, /draft, /priority, /steps, /guide, /plan, /routine under it | 200 | 400, 429, 502, 503 |
| GET, POST, PUT, PATCH, DELETE | /api/courses | 200, 201 | 400, 401, 404 |
| GET, POST, PUT, DELETE | /api/plans, and PUT /api/plans/:id/progress | 200, 201 | 400, 401, 404 |
| GET, PUT | /api/profile | 200 | 400, 401 |
| POST, PUT, DELETE | /api/sync, /calendar, /classroom | 200 | 400, 401, 429, 502, 503 |

401 on `/api/tasks` happens only when an expired or wrong login token is sent. No token means the guest list.

## 7. Test plan
Every endpoint with one success and one error case; bad JSON; unknown id; one student reading another's task; database unreachable (500); every feature in a real browser on desktop and phone width.
