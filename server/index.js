import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { initDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import notesRoutes from "./routes/notes.js";
import attachmentsRoutes from "./routes/attachments.js";
import localFilesRoutes from "./routes/localFiles.js";
import radarRoutes from "./routes/radar.js";
import modelsRoutes from "./routes/models.js";
import { authRequired } from "./middleware/auth.js";

dotenv.config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("tiny"));

app.get("/api/health", (_, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
// localFiles is intentionally unauthenticated — access is controlled by the
// short-lived signed JWT in the URL. Must be mounted BEFORE authRequired routes.
app.use("/api", localFilesRoutes);
app.use("/api/notes", authRequired, notesRoutes);
app.use("/api", authRequired, attachmentsRoutes);
app.use("/api/radar", authRequired, radarRoutes);
app.use("/api/models", authRequired, modelsRoutes);

const port = process.env.PORT || 8080;
initDb()
  .then(() =>
    app.listen(port, () =>
      console.log(`API listening on http://localhost:${port}`)
    )
  )
  .catch((e) => {
    console.error("Startup error:", e);
    process.exit(1);
  });
