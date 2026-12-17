# BetterMe

**CS 2610 Final Project · Calvin Mecham (solo)**

**Live site:** https://betterme-vmlk.onrender.com (click **Try the demo account** on the login page). The free server sleeps when idle, so the first load can take up to a minute.

BetterMe is a personal dashboard for tracking your progress toward being a more well-rounded person. You log in and get one dashboard made of widgets you can turn on, turn off and reorder. Each widget tracks one part of your life, and a few of them look across all of it.

See [PROPOSAL.md](PROPOSAL.md) for the original proposal.

## Stack

- **React SPA** (Vite, React Router v7). Client-side routing, no full-page reloads.
- **Express API** that only returns JSON, plus the one HTML page that loads the SPA.
- **PostgreSQL** with numbered SQL migrations.

Auth (sessions in httpOnly cookies, bcrypt passwords) comes from the class starter project.

## Running it

### Hosting (Render + Neon)

The live version runs on Render (web service) with a Neon Postgres database.

- **Build command:** `npm install && npm run build && npm run migrate` (run `npm run seed` once, or add it back to the build command, only when you want to reset the demo account)
- **Start command:** `npm start`
- **Environment variables:** `NODE_ENV=production`, `TZ=America/Denver`, `DATABASE_URL` (Neon, direct connection), plus the optional API keys below.

In production, Express serves the built React files from `client/dist`, session cookies are `Secure`, and every deploy re-runs migrations. The demo account keeps its data across deploys and is topped up automatically.

### Running Locally

You need Node and PostgreSQL installed.

1. Create a database user and database. In `psql` as your superuser:
   ```sql
   CREATE USER betterme WITH PASSWORD 'your_password';
   CREATE DATABASE betterme WITH OWNER betterme;
   ```
   (Or run `./setup.sh` from Git Bash / WSL / macOS, which does this for you.)
2. Copy `.env.example` to `.env` and put your password in `DATABASE_URL`.
3. Then:
   ```bash
   npm install
   npm run migrate
   npm run seed        # optional: demo account with ~5 weeks of data
   ```
4. In two terminals:
   ```bash
   npm run server-dev
   npm run client-dev
   ```
5. Open **http://localhost:3000** (not the Vite port).


### Media lookups (optional)

The Media page can search real catalogs and fill in the title, cover, year, creator and genres. Add these to `.env`:

```
TMDB_API_KEY=your_tmdb_key        # movies (themoviedb.org, free developer key)
RAWG_API_KEY=your_rawg_key        # games (rawg.io/apidocs, free key)
OPENLIBRARY_CONTACT=you@email.com # books (no key, just identifies the app)
USDA_API_KEY=your_usda_key        # meal builder (api.data.gov/signup, free)
```

Book search works with no key. Without `USDA_API_KEY` the meal builder falls back to USDA's shared demo key, which only allows a handful of lookups per hour. If a key is missing, that search shows a message and you can still type a title by hand. Restart `npm run server-dev` after editing `.env`.

**Demo account** (after `npm run seed`): username `demo`, password `password123`. Running the seed again resets the demo account. While the server runs, it also tops the demo account up: on startup and every 6 hours it adds workouts, meals, sleep, mood and weigh-ins for any of the last 14 days that are missing them, without touching existing entries, so the dashboard never goes stale.

## Features

| Widget | What it does |
| --- | --- |
| Media | Log books, movies and games. Search TMDB, RAWG or Open Library to fill in cover art, year, director/author/developer and genres. Status, half-star rating, notes, time spent. |
| Fitness | Log workouts with any number of exercises. Each exercise is either strength (sets, reps, weight) or cardio (minutes and light/moderate/hard intensity). |
| Nutrition | Daily calorie and macro targets from your weight, height, age, sex, activity level and goal (cut, maintain or bulk), with progress bars for today. Build meals from ingredients (USDA FoodData Central) with calories and macros calculated per ingredient, or quick-add a meal with just calories. "Log again" repeats a past meal. Daily calorie chart and weigh-ins with a weight graph. |
| Sleep | Hours and quality per night, with a graph. |
| Mood | One rating per day, 0.5–5 stars. Rate today straight from the dashboard. |
| Activity Feed | Everything you've logged lately, from every tracker, in one timeline. |
| Balance | Media mix this month plus insights across trackers ("5 movies since your last book"). |
| Weekly Snapshot | This week vs. last week for workouts, calories, sleep, media and mood. |

On the dashboard, drag a widget by its ⠿ handle to move it, click ✕ to remove it, and use **+ Add widget** to bring hidden ones back. Layout is saved per user. Widgets are all the same size and scroll inside. There's a light/dark toggle in the navbar (saved in the browser). The gear icon opens a list view of the same settings.

Dates can't be in the future for any tracker; the server rejects them.

## React views

- `Login` / `Register`
- `Dashboard`: grid of the user's enabled widgets (`components/widgets/`)
- `MediaPage`, `FitnessPage`, `WorkoutDetail`, `NutritionPage`, `SleepPage`, `MoodPage`: full lists with add, edit and delete
- `Customization`: toggle and reorder widgets

## API endpoints

All routes except register, login and `me` require a logged-in user, and every query is filtered by that user.

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Widgets:** `GET /api/widgets`, `PUT /api/widgets/order` (save drag-and-drop order in one transaction), `PUT /api/widgets/:id`
- **Dashboard:** `GET /api/dashboard` (data for every enabled widget in one call)
- **Media:** `GET/POST /api/media`, `PUT/DELETE /api/media/:id`
- **Workouts:** `GET/POST /api/workouts`, `GET/PUT/DELETE /api/workouts/:id`, `POST /api/workouts/:id/exercises`, `PUT/DELETE /api/exercises/:id`
- **Nutrition:** `GET/POST /api/meals`, `GET/PUT/DELETE /api/meals/:id` (POST/PUT accept either `calories` or an `ingredients` list), `GET/POST /api/weights`, `DELETE /api/weights/:id`
- **Sleep:** `GET/POST /api/sleep`, `PUT/DELETE /api/sleep/:id`
- **Mood:** `GET/POST /api/moods`, `PUT/DELETE /api/moods/:id`
- **Nutrition targets:** `GET/PUT /api/nutrition-profile` (returns the profile, calculated targets and today's totals)
- **Food lookups:** `GET /api/foods/search?q=`, `GET /api/foods/:fdcId` (USDA FoodData Central: calories and macros per 100 g, plus the food's serving sizes)
- **Catalog lookups:** `GET /api/catalog/search?type=movie|game|book&q=`, `GET /api/catalog/:source/:id` (Express calls TMDB, RAWG and Open Library so API keys never reach the browser; results are cached in memory for 30 minutes)
- **Summary widgets:** `GET /api/summary/activity`, `GET /api/summary/balance`, `GET /api/summary/weekly`

## Database

Migrations live in `server/migrations/`.

- `users`, `sessions` (from the starter)
- `widgets`: catalog of available widgets (seeded by its migration)
- `user_widgets`: many-to-many between users and widgets, with `enabled` and `position`
- `workout_exercises.kind` is `strength` or `cardio`; strength rows use `sets`/`reps`/`weight` and cardio rows use `duration_min`/`intensity` (checked by the server and by database constraints).
- `media_entries` also stores the linked catalog item (`external_source`, `external_id`, `cover_url`, `release_year`, `creator`, `genres`)
- `nutrition_profiles`: one row per user (one-to-one). Targets are calculated from it on request with the Mifflin-St Jeor formula, not stored.
- `meal_ingredients` belongs to `meal_logs` (one-to-many, cascade delete). The server looks up each ingredient in USDA, converts the amount to grams and calculates its calories, then saves the meal's total in `meal_logs.calories` in the same transaction.
- `media_entries`, `workouts` → `workout_exercises` (one-to-many, cascade delete), `meal_logs`, `weight_logs`, `sleep_logs`, `mood_logs`, all belonging to a user

Rules like "one mood per day", "half-star ratings only" and "one sleep entry per night" are enforced with database constraints, not just the frontend. The activity feed is a `UNION ALL` across every tracker table, and the balance and weekly widgets are built from aggregate queries.

## Credits

Movie data and posters from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB. Game data from [RAWG](https://rawg.io/). Book data from [Open Library](https://openlibrary.org/). Nutrition data from [USDA FoodData Central](https://fdc.nal.usda.gov/).

## Project layout

```
server/
  server.js            Express app and route mounting
  migrate.js, seed.js  migration runner and demo data
  controllers/         routers (request/response only)
  models/              all SQL lives here
  helpers/             validation and the balance insights
  services/            calls to TMDB, RAWG, Open Library and USDA
client/src/
  pages/               one file per view
  components/          shared pieces, charts, star rating
  components/widgets/  one file per dashboard widget
  hooks/, utils/       useFetch, api helper, date formatting
```
