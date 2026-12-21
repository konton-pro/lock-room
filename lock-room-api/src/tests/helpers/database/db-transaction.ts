import { afterEach, beforeEach } from "bun:test";
import { NodePgTransaction } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { pool } from "@database/connection";
import { db } from "@database/index";

export function dbTransaction() {
  const transaction = db.transaction;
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
    // Route transactions must use savepoints, never commit the outer test transaction.
    const driver = db as unknown as {
      dialect: ConstructorParameters<typeof NodePgTransaction>[0];
      session: ConstructorParameters<typeof NodePgTransaction>[1];
    };
    const outer = new NodePgTransaction(
      driver.dialect,
      driver.session,
      undefined,
    );
    db.transaction = outer.transaction.bind(outer) as typeof db.transaction;
  });

  afterEach(async () => {
    await client.query("ROLLBACK");
    db.transaction = transaction;
    client.release();
    session.client = pool;
  });
}

export default dbTransaction;
