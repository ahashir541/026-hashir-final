import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { findUser } from "./middleware/user.js";
import { assistant } from "./routes/assistant.js";
import { auth } from "./routes/auth.js";
import { tasks } from "./routes/tasks.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(cors({ origin: config.frontendUrls }));
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => res.json({ message: "Student Task Tracker API is running", tasks: "/api/tasks" }));
app.use("/api/auth", auth);
app.use("/api/assistant", findUser, assistant);
app.use("/api/tasks", findUser, tasks);
app.use(notFound);
app.use(errorHandler);

// Vercel starts the exported app itself. Everywhere else, listen on PORT.
if (!process.env.VERCEL) app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));

export default app;
