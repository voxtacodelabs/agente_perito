import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema.js";

// A pooled connection is reused across requests. In serverless environments,
// keep the pool small (2-5) and rely on your platform's connection proxy
// (e.g. PlanetScale, RDS Proxy) rather than opening a pool per invocation.
const pool = mysql.createPool({
  uri: process.env.DATABASE_URL, // mysql://user:pass@host:3306/agente_perito
  connectionLimit: Number(process.env.DB_POOL_SIZE ?? 10),
  waitForConnections: true,
  enableKeepAlive: true,
});

export const db = drizzle(pool, { schema, mode: "default" });
export type DB = typeof db;
