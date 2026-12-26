// Loaded before every test: they never touch a real database, whatever is set where they run.
// Empty and not deleted: Colyseus reads .env files later, and those don't replace what's there.
process.env.DATABASE_URL = "";
process.env.STATE_DIRECTORY = "";
