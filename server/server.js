import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { create } from "express-handlebars";
import { loadUser } from "./middleware/auth.js";

import authController from "./controllers/auth.js";
import widgetsController from "./controllers/widgets.js";
import dashboardController from "./controllers/dashboard.js";
import mediaController from "./controllers/media.js";
import { workoutsRouter, exercisesRouter } from "./controllers/workouts.js";
import { mealsRouter, weightsRouter } from "./controllers/nutrition.js";
import sleepController from "./controllers/sleep.js";
import moodsController from "./controllers/moods.js";
import summaryController from "./controllers/summary.js";
import catalogController from "./controllers/catalog.js";
import foodsController from "./controllers/foods.js";
import { startDemoTopUp } from "./demoTopUp.js";
import nutritionProfileController from "./controllers/nutritionProfile.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;
const VITE_ORIGIN = process.env.VITE_ORIGIN || "http://localhost:5173";

// Handlebars setup
const hbs = create({ defaultLayout: false });
app.engine("handlebars", hbs.engine);
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(loadUser);

// API Routes
app.use("/api/auth", authController);
app.use("/api/widgets", widgetsController);
app.use("/api/dashboard", dashboardController);
app.use("/api/media", mediaController);
app.use("/api/workouts", workoutsRouter);
app.use("/api/exercises", exercisesRouter);
app.use("/api/meals", mealsRouter);
app.use("/api/weights", weightsRouter);
app.use("/api/sleep", sleepController);
app.use("/api/moods", moodsController);
app.use("/api/summary", summaryController);
app.use("/api/catalog", catalogController);
app.use("/api/foods", foodsController);
app.use("/api/nutrition-profile", nutritionProfileController);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found." });
});

// Serve the React app
if (process.env.NODE_ENV === "production") {
  // In production, load the Vite manifest and serve built files from client/dist
  const manifestPath = path.join(
    __dirname,
    "../client/dist/.vite/manifest.json"
  );
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  const entries = Object.values(manifest).filter((e) => e.isEntry);
  const jsFiles = entries.map((e) => e.file);
  const cssFiles = [...new Set(entries.flatMap((e) => e.css || []))];

  app.use(express.static(path.join(__dirname, "../client/dist")));

  app.get("*", (req, res) => {
    res.render("index", {
      isDev: false,
      jsFiles,
      cssFiles,
    });
  });
} else {
  // In development, redirect asset/file requests to the Vite dev server
  app.use((req, res, next) => {
    if (req.path.includes(".")) {
      return res.redirect(`${VITE_ORIGIN}${req.path}`);
    }
    next();
  });

  // In development, Express serves the HTML which loads JS from Vite dev server
  app.get("*", (req, res) => {
    res.render("index", { isDev: true, viteOrigin: VITE_ORIGIN });
  });
}

app.listen(PORT, () => {
  startDemoTopUp();
  console.log(`Server running on http://localhost:${PORT}`);
});
