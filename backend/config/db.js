const mysql = require('mysql2/promise');
require('dotenv').config();

function buildDbConfig(includeDatabase = true) {
  const connUrl = process.env.DATABASE_URL || process.env.TIDB_URL || process.env.MYSQL_URL;
  if (connUrl) {
    const parsed = new URL(connUrl);
    const sslParam = parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('ssl');
    const isLocalHost = ['localhost', '127.0.0.1'].includes(parsed.hostname);
    const useSsl =
      process.env.DB_SSL === 'true' ||
      (!isLocalHost && (!sslParam || sslParam.toLowerCase() !== 'disabled'));

    const cfg = {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_POOL_LIMIT) || 5,
      queueLimit: 0,
      decimalNumbers: true,
      timezone: '+05:30',
    };
    if (includeDatabase) {
      cfg.database =
        parsed.pathname.replace(/^\//, '') ||
        process.env.TIDB_DATABASE ||
        process.env.DB_NAME ||
        'courier_management_db';
    }
    if (useSsl) {
      cfg.ssl = {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: process.env.DB_SSL_STRICT === 'true',
      };
    }
    return cfg;
  }

  const host = process.env.TIDB_HOST || process.env.DB_HOST || 'localhost';
  const port = Number(process.env.TIDB_PORT || process.env.DB_PORT) || 3306;
  const user = process.env.TIDB_USER || process.env.DB_USER || 'root';
  const password = process.env.TIDB_PASSWORD ?? process.env.DB_PASSWORD ?? '';
  const database = process.env.TIDB_DATABASE || process.env.DB_NAME || 'courier_management_db';
  const isLocalHost = ['localhost', '127.0.0.1'].includes(host);
  const useSsl = process.env.DB_SSL === 'true' || Boolean(process.env.TIDB_HOST) || !isLocalHost;

  const cfg = {
    host,
    port,
    user,
    password,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_LIMIT) || 5,
    queueLimit: 0,
    decimalNumbers: true,
    timezone: '+05:30',
  };
  if (includeDatabase) {
    cfg.database = database;
  }
  if (useSsl) {
    cfg.ssl = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_STRICT === 'true',
    };
  }
  return cfg;
}

const pool = mysql.createPool(buildDbConfig(true));
pool.buildDbConfig = buildDbConfig;

module.exports = pool;
