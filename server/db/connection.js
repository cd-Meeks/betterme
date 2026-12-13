import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Run ./setup.sh, or copy .env.example to .env and fill in your database credentials."
  );
}

pg.types.setTypeParser(1082, (value) => value);
pg.types.setTypeParser(1700, (value) => parseFloat(value));
pg.types.setTypeParser(20, (value) => parseInt(value, 10));

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options: `-c timezone=${timeZone}`,
});

export default pool;
