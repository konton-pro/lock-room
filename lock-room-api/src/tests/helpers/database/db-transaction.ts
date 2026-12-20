import { afterEach, beforeEach } from "bun:test";
import type { PoolClient } from "pg";
import { pool } from "@database/connection";
import { db } from "@database/index";

export function dbTransaction() {
  let client: PoolClient;
  // Drizzle keeps its driver session internal. Only the test transaction
  // helper swaps its client between the pooled and transaction connections.
  const { session } = db as unknown as {
    session: { client: PoolClient | typeof pool };
  };

  beforeEach(async () => {
    client = await pool.connect();
    await client.query("BEGIN");
    session.client = client;
  });

  afterEach(async () => {
    await client.query("ROLLBACK");
    client.release();
    session.client = pool;
  });
}

export default dbTransaction;
