import express from "express";
import cors from "cors";
import path from "node:path";
import { router as testimonialsRouter } from "./routes/testimonials.js";

export const app = express();

// Wide-open CORS is intentional here: every endpoint under /api is either
// public read-only data (wall, widget) or the unauthenticated dashboard
// that the brief explicitly says doesn't need protecting.
app.use(cors());
app.use(express.json());

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
// Serves server/public/widget.js at GET /widget.js for third-party embeds.
app.use(express.static(path.join(process.cwd(), "public")));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api", testimonialsRouter);

// Centralized error handler — catches multer errors (bad file type, too large)
// and anything else thrown/rejected in a route, so the client always gets JSON.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 400).json({ error: "request_failed", message: err.message || "Something went wrong." });
});
