import 'dotenv/config';
import pg from 'pg';

// One shared pool of connections, used by all repositories.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

// Without this listener a lost connection would stop the whole server
pool.on('error', (err) => console.error('Database error:', err.message));

// Called once at startup, so a wrong password or a stopped database is visible at once.
export async function checkConnection() {
  try {
    const { rows } = await pool.query('SELECT NOW()');
    console.log('Connected to PostgreSQL, database time:', rows[0].now);
  } catch (err) {
    console.error('Could not connect to PostgreSQL:', err.message || err.code);
  }
}
