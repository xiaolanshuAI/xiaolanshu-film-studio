import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const studios = sqliteTable("studio",{
  id:text("id").primaryKey(), rev:integer("rev").notNull(), data:text("data").notNull()
});
export const presence=sqliteTable("presence",{
  id:text("id").primaryKey(),seen:integer("seen").notNull()
});
