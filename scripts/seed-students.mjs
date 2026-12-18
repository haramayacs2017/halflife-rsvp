// Generates .tmp/students.sql from the hu-std-lookup-sdk dataset.
// Run: node scripts/seed-students.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const data = JSON.parse(
  readFileSync(new URL("../node_modules/hu-std-lookup-sdk/src/data.json", import.meta.url), "utf8"),
);

const rows = Object.values(data.students ?? data);
const norm = (v) => String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase().replace(/^ugpr/, "");
const q = (v) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);

const BATCH = 250;
const lines = ["DELETE FROM students;"];

for (let i = 0; i < rows.length; i += BATCH) {
  const chunk = rows.slice(i, i + BATCH);
  const values = chunk.map((r) =>
    `(${q(r.id)}, ${q(norm(r.id))}, ${q(r.name)}, ${q(r.dept)}, ${q(r.year)}, ${q(r.campus)})`,
  );
  lines.push(
    `INSERT OR IGNORE INTO students (id, id_norm, name, dept, year, campus) VALUES\n${values.join(",\n")};`,
  );
}

mkdirSync(new URL("../.tmp/", import.meta.url), { recursive: true });
const out = new URL("../.tmp/students.sql", import.meta.url);
writeFileSync(out, lines.join("\n"));
console.log(`wrote ${rows.length} students -> ${out.pathname}`);
