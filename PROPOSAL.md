# BetterMe — Final Project Proposal

**Team:** Calvin Mecham (solo)
**Submission method:** Zip file. It runs with `npm install`, `npm run migrate`, `npm run client-dev`, `npm run server-dev`.

## What I'm building and why it's useful

BetterMe is a personal dashboard for tracking your progress toward being a more well-rounded person. Instead of keeping separate apps for each facet of your personality/life, BetterMe is a dashboard where you can keep widgets to track each area. For example, a letterboxd style rating system not only for movies, books, and games, or a fitness widget where you can track your daily activity. BetterMe shows how you're doing across several areas at once, all linked by one BetterMe account.

## Target audience and use

The app is for students and young adults who want a simple way to keep themselves accountable. A typical user logs a workout after the gym, adds a movie they finished, and logs their meals for the day. Then they check the dashboard to see trends and recent activity. Maybe you see you've logged 6 movies since your last book, and realize that you want to start reading more, or you see that your gym activity has gone down, and video games up. 

## Features

**Core features (what I'm committing to):**
- Account registration, login and logout. Each user only sees their own data.
- A dashboard of widgets that the user can toggle on and off and reorder. These settings are saved per user.
- ***Media widget:*** log books, movies and games with a status (in progress or finished), a rating and notes. The dashboard shows the most recent items.
- ***Fitness widget:*** log workouts, each with multiple exercises (sets, reps and weight). The dashboard shows workouts done this week.
- ***Nutrition widget:*** log meals with their calories, see daily calorie totals, and log weigh-ins with a line graph of weight over time.
- ***Sleep widget:*** log hours slept and sleep quality each night, with a graph of sleep over time.
- ***Mood widget:*** rate your day once per day from 0.5 to 5 stars (half stars allowed), with an optional note.
- ***Activity feed widget:*** a timeline of everything recently logged across all the trackers.
- ***Weekly snapshot widget:*** this week compared to last week (workouts, calories, sleep, media finished, average mood).
- A full page for each tracker where you can add, edit and delete entries.

**Stretch goals:**
- School widget: track classes and upcoming assignments (pulled from Canvas api probably?).
- Goals and streaks, for example "read 2 books this month" or "work out 3 days in a row." These aren't marked down by the user, they are auto marked upon completion via widget logs.
- Recipe tracking in nutrition widget.
- Mood connections: find patterns between your mood and what you did that day (e.g. higher mood on gym days, lower mood after bad sleep).
- Mobile compatibility
- Balance widget: insights across trackers, like your media mix this month or gym days vs. game hours.

**Why this is appropriately sized:** The core is five trackers, three summary widgets that only read existing data, plus login and widget settings. That's 10 tables and about 35 endpoints, a bit of work, but not overly complicated. That's enough to be a real app that uses relational data, but it's doable solo by Dec 18 with AI help. Each stretch goal is a separate widget or feature, so I can add them one at a time if I have time left over, without changing the core.

## Stack

I'm using the required stack with **no substitutions**: React Router for client-side routing that calls an Express API returning JSON, backed by PostgreSQL. Express only serves JSON and the initial HTML page that loads the SPA. I'll start from the class starter project and reuse its auth.

**React views:**
- `Login` / `Register`
- `Dashboard`: a grid of the user's enabled widgets
- `MediaPage`, `FitnessPage` (plus a workout detail view), `NutritionPage`, `SleepPage`, `MoodPage`: full lists and forms for each tracker
- `Customization`: toggle and reorder widgets

**Express API endpoints:**
- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- Widgets: `GET /api/widgets`, `PUT /api/widgets/:id` (enable/disable, position)
- Dashboard: `GET /api/dashboard` (summary data for every enabled widget in one call)
- Media: `GET/POST /api/media`, `PUT/DELETE /api/media/:id`
- Workouts: `GET/POST /api/workouts`, `GET/PUT/DELETE /api/workouts/:id`, `POST /api/workouts/:id/exercises`, `PUT/DELETE /api/exercises/:id`
- Nutrition: `GET/POST /api/meals`, `PUT/DELETE /api/meals/:id`, `GET/POST /api/weights`, `DELETE /api/weights/:id`
- Sleep: `GET/POST /api/sleep`, `PUT/DELETE /api/sleep/:id`
- Mood: `GET/POST /api/moods`, `PUT/DELETE /api/moods/:id`
- Summary widgets: `GET /api/summary/activity`, `GET /api/summary/balance`, `GET /api/summary/weekly`

**Database tables and relationships:**
- `users`: id, email, username, password_hash, created_at
- `widgets`: id, key, name. This is the catalog of available widgets.
- `user_widgets`: user_id → users, widget_id → widgets, enabled, position. It's a many-to-many join table that stores each user's dashboard layout.
- `media_entries`: id, user_id → users, type (book/movie/game), title, status, rating, notes, completion_date, time_spent (minutes)
- `workouts`: id, user_id → users, workout_date, notes, length (minutes)
- `workout_exercises`: id, workout_id → workouts (cascade delete), name, sets, reps, weight
- `weight_logs`: id, user_id → users, logged_on, weight
- `meal_logs`: id, user_id → users, logged_on, title, calories
- `sleep_logs`: id, user_id → users, sleep_date, hours, quality (1–5)
- `mood_logs`: id, user_id → users, logged_on, rating (0.5–5 in steps of 0.5), note. Unique on (user_id, logged_on) so there's only one rating per day.

## Meaningful database use

Everything the app shows comes from the database. Nothing is hard-coded or stored only on the client. The dashboard layout is a relationship between users and widgets. Workouts have a one-to-many relationship with their exercises. The dashboard endpoint runs real queries, including joins and aggregates such as workouts this week, most recent media, calories per day, and weight over a date range. The activity feed combines rows from every tracker table into one timeline, and the balance and weekly snapshot widgets are built entirely from aggregate queries. The one-mood-per-day rule is enforced by a database constraint, not just the frontend. Every query is filtered by the logged-in user, so the database is also what keeps each user's data separate.

## How I'll use AI

**Tools:** Claude Code as the main agent working in the repo, and Claude chat for planning and explanations.

**Tasks I'll hand off:**

- Writing migrations and seed data from the schema above
- Building Express routes and SQL queries for each endpoint
- Building React views and components, routing, and forms
- CSS and layout, plus the weight, calorie and sleep graphs
- Identifying errors from the terminal to speed up my debugging process.

**How I'll verify the output:**
- Build one feature at a time and read every diff before committing. I'll ask Claude to explain anything I don't understand until I could explain it myself.
- Test each endpoint directly and check the rows in `psql`.
- Click through the whole app in the browser after each feature, including logging in as a second user to make sure data doesn't leak between accounts.
- Run the four `npm` commands on a fresh database before submitting, to make sure the zip actually runs.

## What I need to learn, risks and open questions

**To learn:** React Router and state management across views, a charting library for the weight graph (maybe Recharts or something similar??), and creating dynamic widgets which change and save as things are added from the dashboard.

**Risks:**
- Time. I work long days, and the project is due Dec 18. Keeping the stretch goals separate means I can cut them without breaking anything.
- AI writing code in ways I don't understand, and therefore can't meaningfully change. Reviewing small diffs and using it as a tool rather than a sole developer will counter that.
- Overconfidence leading to incorrect scope assumptions.

**Open questions:** Is pulling assignments from Canvas worth attempting as a stretch goal, or is it too risky because of the API and auth setup? Should the graphs use a library, or should it be done by hand?
