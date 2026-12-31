import pg from 'pg';

// Preserve calendar dates and local timestamp strings used by the API.
const types = {
  getTypeParser(oid, format) {
    if (format !== 'binary') {
      if (oid === 1082) return value => value;
      if (oid === 1184) return value => value.slice(0, 19);
      if (oid === 20) return value => Number.isSafeInteger(Number(value)) ? Number(value) : value;
    }
    return pg.types.getTypeParser(oid, format);
  },
};

export const db = new pg.Pool({ types, connectionTimeoutMillis: 10000 });

export async function q(sql, args = [], connection = db) {
  const result = await connection.query(sql, args);
  return result.command === 'SELECT' ? result.rows : result;
}

export async function tx(fn) {
  const connection = await db.connect();
  try {
    await connection.query('BEGIN');
    const result = await fn(connection);
    await connection.query('COMMIT');
    return result;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}
