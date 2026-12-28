import { pool } from '../config/db.js';

export async function findAll() {
  const { rows } = await pool.query('SELECT id, name FROM genres ORDER BY name');
  return rows;
}
