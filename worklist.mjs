// The weekly run's work list (WEEKLY_TASK.md, step 2).
//   node worklist.mjs                 lists every event page to open this run, numbered
//   node worklist.mjs --check <file>  checks a drafted commit message's "Checked:" line the way the app will
import { readFileSync } from "node:fs";
import { checkedProblem, madridToday, sourcePages } from "./research-rules.mjs";

const items = JSON.parse(readFileSync(new URL("./events.json", import.meta.url), "utf8")).items;
const today = madridToday();
if (process.argv[2] === "--check") {
  const problem = checkedProblem(readFileSync(process.argv[3], "utf8"), items, today);
  if (problem) {
    console.error(`not ok: ${problem}`);
    process.exit(1);
  }
  console.log("Checked line ok");
} else {
  const pages = sourcePages(items, today);
  pages.forEach((p, n) => console.log(`${n + 1}. ${p}`));
  console.log(`\n${pages.length} event pages to open. At least ${Math.ceil(pages.length * 0.8)} must be opened, plus at least 20 of the 23 town sites and the park's notice pages.`);
  console.log(`Commit message line 2: Checked: <opened> of ${pages.length} event pages opened, <n> of 23 town sites, park pages yes`);
}
