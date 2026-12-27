import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env.js";

export type Transaction = Parameters<Parameters<Database["orm"]["transaction"]>[0]>[0];

@Injectable()
export class Database implements OnModuleDestroy {
  private readonly client = postgres(env.DATABASE_URL);
  readonly orm = drizzle(this.client);

  onModuleDestroy() {
    return this.client.end();
  }
}
