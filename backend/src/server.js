import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { findUser, needUser } from "./middleware/user.js";
import { assistant } from "./routes/assistant.js";
import { auth } from "./routes/auth.js";
import { courses } from "./routes/courses.js";
import { plans } from "./routes/plans.js";
import { profile } from "./routes/profile.js";
import { sync } from "./routes/sync.js";
import { tasks } from "./routes/tasks.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(cors({ origin: config.frontendUrls, maxAge: 7200 }));
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => res.json({ message: "Student Task Tracker API is running", tasks: "/api/tasks" }));
app.use("/api/auth", auth);
app.use("/api/assistant", findUser, assistant);
app.use("/api/tasks", findUser, tasks);
app.use("/api/courses", findUser, needUser, courses);
app.use("/api/plans", findUser, needUser, plans);
app.use("/api/profile", findUser, needUser, profile);
app.use("/api/sync", findUser, needUser, sync);
app.use(notFound);
app.use(errorHandler);

// Vercel starts the exported app itself. Everywhere else, listen on PORT.
if (!process.env.VERCEL) app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));

export default app;
