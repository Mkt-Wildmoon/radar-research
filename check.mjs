// Checks events.json with the same rules the app uses. Run: node check.mjs
// The app checks the file again with its own copy of the rules before anything is shown.
import { readFileSync } from "node:fs";
import { checkResearch } from "./research-rules.mjs";

let data;
try {
  data = JSON.parse(
    readFileSync(new URL("./events.json", import.meta.url), "utf8"),
  );
} catch (e) {
  console.error(`error: events.json is not valid JSON (${e.message})`);
  process.exit(1);
}
const errors = checkResearch(data, { strict: true });
for (const e of errors) console.error(`error: ${e}`);
if (errors.length) {
  console.error(`${errors.length} error(s). Fix them before pushing.`);
  process.exit(1);
}
console.log(`events.json ok: ${data.items.length} items`);
