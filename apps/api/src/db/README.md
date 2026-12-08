# Database layer

- SQLite, one file: `data/artrium.db` (or `$DATA_DIR/artrium.db`), opened with Node's built-in `node:sqlite`.
- Schema changes live in `apps/api/migrations/` as numbered SQL files (`0001_initial.sql`, ...). The server applies
  any new ones when it starts, and records them in the `d1_migrations` table.
- Always use prepared statements with `.bind()`; never concatenate user input into SQL.
