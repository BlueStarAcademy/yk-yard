require("dotenv").config();
const { spawnSync } = require("node:child_process");
const { Client } = require("pg");

const SCHEMA = "yk_base";
const ADVISORY_LOCK_KEY = 87231401;

function connectionString(url) {
  return url.replace(/[?&]schema=[^&]*/g, "").replace(/\?$/, "");
}

function quoteIdent(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function ownedPieces(row) {
  const copies = Math.max(0, Number(row.copies) || 0);
  const level = Math.max(0, Number(row.level) || 0);
  return level > 0 ? copies + 1 : copies;
}

function mergeGearRows(rows) {
  const totalOwned = rows.reduce((sum, row) => sum + ownedPieces(row), 0);
  const maxLevel = rows.reduce((max, row) => Math.max(max, Math.max(0, Number(row.level) || 0)), 0);
  const nextLevel = Math.max(maxLevel, totalOwned > 0 ? 1 : 0);
  const nextCopies = Math.max(0, totalOwned - (nextLevel > 0 ? 1 : 0));
  const keeper = [...rows].sort((a, b) => {
    const levelDiff = (Number(b.level) || 0) - (Number(a.level) || 0);
    if (levelDiff) return levelDiff;
    const copiesDiff = (Number(b.copies) || 0) - (Number(a.copies) || 0);
    if (copiesDiff) return copiesDiff;
    return String(a.id).localeCompare(String(b.id));
  })[0];
  return { keeperId: keeper.id, copies: nextCopies, level: nextLevel };
}

async function tableExists(client, table) {
  const result = await client.query(
    `select 1
     from information_schema.tables
     where table_schema = $1 and table_name = $2`,
    [SCHEMA, table],
  );
  return result.rowCount > 0;
}

async function columnExists(client, table, column) {
  const result = await client.query(
    `select 1
     from information_schema.columns
     where table_schema = $1 and table_name = $2 and column_name = $3`,
    [SCHEMA, table, column],
  );
  return result.rowCount > 0;
}

async function listUniqueIndexes(client) {
  const result = await client.query(
    `select i.relname as indexname, pg_get_indexdef(i.oid) as indexdef
     from pg_index x
     join pg_class t on t.oid = x.indrelid
     join pg_class i on i.oid = x.indexrelid
     join pg_namespace n on n.oid = t.relnamespace
     where n.nspname = $1
       and t.relname = 'GearStock'
       and x.indisunique
       and not x.indisprimary`,
    [SCHEMA],
  );
  return result.rows;
}

function isOldGearUnique(indexdef) {
  const def = indexdef.toLowerCase();
  return def.includes("yardid") && def.includes("gearid") && !def.includes("grade");
}

function isNewGearUnique(indexdef) {
  const def = indexdef.toLowerCase();
  return def.includes("yardid") && def.includes("gearid") && def.includes("grade");
}

async function dropIndex(client, indexName) {
  await client.query(`drop index if exists ${quoteIdent(SCHEMA)}.${quoteIdent(indexName)}`);
}

async function mergeDuplicateGearStock(client) {
  const groups = await client.query(
    `select "yardId", "gearId", grade
     from ${quoteIdent(SCHEMA)}."GearStock"
     group by "yardId", "gearId", grade
     having count(*) > 1`,
  );
  if (!groups.rowCount) {
    console.log("GearStock duplicates: none");
    return 0;
  }

  let mergedGroups = 0;
  for (const group of groups.rows) {
    const rows = await client.query(
      `select id, copies, level
       from ${quoteIdent(SCHEMA)}."GearStock"
       where "yardId" = $1 and "gearId" = $2 and grade = $3
       order by id
       for update`,
      [group.yardId, group.gearId, group.grade],
    );
    if (rows.rowCount < 2) continue;
    const merged = mergeGearRows(rows.rows);
    await client.query(
      `update ${quoteIdent(SCHEMA)}."GearStock"
       set copies = $2, level = $3
       where id = $1`,
      [merged.keeperId, merged.copies, merged.level],
    );
    const extraIds = rows.rows.map((row) => row.id).filter((id) => id !== merged.keeperId);
    await client.query(
      `delete from ${quoteIdent(SCHEMA)}."GearStock" where id = any($1::text[])`,
      [extraIds],
    );
    mergedGroups += 1;
    console.log(
      `Merged GearStock ${group.yardId}/${group.gearId}/${group.grade}: kept ${merged.keeperId}, copies=${merged.copies}, level=${merged.level}, removed=${extraIds.length}`,
    );
  }
  return mergedGroups;
}

async function prepareGearStock() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const client = new Client({ connectionString: connectionString(url) });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [ADVISORY_LOCK_KEY]);
    await client.query("begin");
    try {
      if (!(await tableExists(client, "GearStock"))) {
        await client.query("commit");
        console.log("GearStock table is absent; Prisma will create it.");
        return;
      }

      if (!(await columnExists(client, "GearStock", "grade"))) {
        await client.query(
          `alter table ${quoteIdent(SCHEMA)}."GearStock"
           add column grade text not null default 'normal'`,
        );
        console.log("Added GearStock.grade with default normal.");
      }

      const merged = await mergeDuplicateGearStock(client);
      if (merged > 0) {
        console.log(`Merged ${merged} duplicate GearStock group(s).`);
      }

      const uniqueIndexes = await listUniqueIndexes(client);
      for (const index of uniqueIndexes) {
        if (isOldGearUnique(index.indexdef)) {
          await dropIndex(client, index.indexname);
          console.log(`Dropped old unique index ${index.indexname}.`);
        }
      }

      const hasNewUnique = uniqueIndexes.some((index) => isNewGearUnique(index.indexdef));
      if (!hasNewUnique) {
        await client.query(
          `create unique index if not exists "GearStock_yardId_gearId_grade_key"
           on ${quoteIdent(SCHEMA)}."GearStock" ("yardId", "gearId", grade)`,
        );
        console.log("Created unique index GearStock_yardId_gearId_grade_key.");
      }

      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  } finally {
    try {
      await client.query("select pg_advisory_unlock($1)", [ADVISORY_LOCK_KEY]);
    } catch {
      // Connection may already be closed after a failure.
    }
    await client.end();
  }
}

function pushSchema() {
  const result = spawnSync("npx", ["prisma", "db", "push"], {
    stdio: "inherit",
    shell: true,
    env: process.env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function main() {
  await prepareGearStock();
  pushSchema();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
