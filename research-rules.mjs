// Rules for the weekly AI research file (events.json): local events and park alerts only.
// Self-contained on purpose: the research repo (Mkt-Wildmoon/radar-research) carries an exact copy
// so the weekly task can check its own work, and the app checks again with this copy, from main,
// before anything reaches the app. Change both copies together.

export const RESEARCH_TOWNS = [
  "aiguafreda",
  "arbucies",
  "breda",
  "campins",
  "canovelles",
  "canoves-i-samalus",
  "cardedeu",
  "centelles",
  "el-brull",
  "figaro-montmany",
  "fogars-de-montclus",
  "gualba",
  "la-garriga",
  "montseny",
  "riells-i-viabrea",
  "sant-antoni-de-vilamajor",
  "sant-celoni",
  "sant-esteve-de-palautordera",
  "sant-feliu-de-buixalleu",
  "sant-pere-de-vilamajor",
  "seva",
  "tagamanent",
  "viladrau",
  "barcelona",
];
export const MAX_ITEMS = 250;

const FIELDS = new Set([
  "category",
  "type",
  "title_en",
  "title_es",
  "title_original",
  "start",
  "end",
  "time_utc",
  "night",
  "town",
  "scope",
  "description_en",
  "description_es",
  "source_url",
  "status",
  "last_checked",
  "weekday",
]);
const TEXT = ["type", "title_en", "title_es", "title_original", "description_en", "description_es"];
const PRICE = /€|\$|£|\beur(os?)?\b|\buplift|\brate[- ]?plan|\btarifa|\bpreu\b|\bprecio\b|\bprice\b/i;
// Sky events come only from official sources; the research may add seasonal nature notes only.
const SKY_WORDS =
  /meteor|eclips|\bmoon|\blluna|\bluna\b|solstic|solstici|equino|perse[ií]d|gemin[ií]d|quadrant|quadr[aà]ntid|lyrid|l[ií]rid|leonid|orionid|draconid|estels|estrellas fugaces|planet|conjunc/i;
const CONTROL = /[\u0000-\u0009\u000B-\u001F\u007F]/;
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const UTC_STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z$/;
// An event's time: the same pattern the app uses when it loads the file (no fractions of a second).
const UTC_MINUTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z$/;
const DAY = 86400000;

function dayNum(s) {
  if (typeof s !== "string" || !YMD.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return t.getTime() / DAY;
}

/** Text that is safe to print in a log: no control characters, short. */
export function logSafe(v) {
  return String(v ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .slice(0, 80);
}

/** Today's date in Madrid as YYYY-MM-DD. */
export function madridToday(now = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date(now));
}

/**
 * Checks a parsed events.json. Returns a list of plain-English errors (empty = fine).
 * strict: also refuse items that ended more than 30 days ago (used by the weekly task and the weekly
 *   merge; not at app builds, so an old file never blocks a code update).
 * maxAgeDays: when set, last_run_utc must be at most that many days old (used by the weekly merge).
 */
export function checkResearch(data, { now = Date.now(), maxAgeDays = null, strict = false } = {}) {
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) return ["the file must be a JSON object"];
  for (const k of Object.keys(data)) if (k !== "last_run_utc" && k !== "items") errors.push(`unknown top-level field "${logSafe(k)}"`);

  const run = data.last_run_utc;
  if (typeof run !== "string" || !UTC_STAMP.test(run) || Number.isNaN(Date.parse(run))) {
    errors.push('last_run_utc must look like "2026-12-21T05:30:00Z"');
  } else {
    const t = Date.parse(run);
    if (t > now + 3600000) errors.push("last_run_utc is in the future");
    if (maxAgeDays !== null && now - t > maxAgeDays * DAY) errors.push(`last_run_utc is more than ${maxAgeDays} days old`);
  }

  if (!Array.isArray(data.items)) return [...errors, "items must be a list"];
  if (data.items.length > MAX_ITEMS) errors.push(`${data.items.length} items, more than the ${MAX_ITEMS} allowed`);

  const today = dayNum(madridToday(now));
  data.items.forEach((it, i) => {
    const where = `item ${i + 1} ("${logSafe(it && it.title_en)}", ${logSafe(it && it.start)})`;
    const bad = (msg) => errors.push(`${where}: ${msg}`);
    if (!it || typeof it !== "object" || Array.isArray(it)) return bad("must be an object");
    for (const k of Object.keys(it)) if (!FIELDS.has(k)) bad(`field "${logSafe(k)}" is not allowed`);

    for (const k of [...TEXT, "source_url", "start", "end", "time_utc", "town", "scope", "status", "last_checked"]) {
      if (it[k] !== undefined && it[k] !== null && typeof it[k] !== "string") bad(`${k} must be text`);
    }
    const s = (k) => (typeof it[k] === "string" ? it[k] : "");
    for (const k of TEXT) if (CONTROL.test(s(k).replace(/\n/g, ""))) bad(`${k} has control characters`);

    if (!["local", "alerts", "sky"].includes(it.category)) bad("category must be local, alerts or sky (seasonal only)");
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(s("type"))) bad("type must be a short lowercase word, e.g. fair");
    if (!s("title_en").trim() || s("title_en").length > 120) bad("title_en is required, max 120 characters");
    if (!s("title_es").trim() || s("title_es").length > 120) bad("title_es is required, max 120 characters");
    if (s("title_original").length > 120) bad("title_original max 120 characters");
    if (s("description_en").length > 280) bad("description_en max 280 characters");
    if (s("description_es").length > 280) bad("description_es max 280 characters");

    const start = dayNum(it.start);
    const end = dayNum(it.end ?? it.start);
    if (start === null) bad("start must be a real date YYYY-MM-DD");
    if (end === null) bad("end must be a real date YYYY-MM-DD");
    if (start !== null && end !== null) {
      if (end < start) bad("end is before start");
      if (end - start > 366) bad("longer than a year");
      if (strict && end < today - 30) bad("ended more than 30 days ago: drop it");
      if (start > today + 400) bad("more than 400 days ahead");
    }
    if (it.time_utc !== undefined && it.time_utc !== null && !UTC_MINUTE.test(s("time_utc")))
      bad('time_utc must look like "2027-01-17T10:00Z"');
    if (it.night !== undefined && typeof it.night !== "boolean") bad("night must be true or false");
    if (it.weekday !== undefined && !(Number.isInteger(it.weekday) && it.weekday >= 0 && it.weekday <= 6))
      bad("weekday must be 0 (Monday) to 6");
    // 1 Jan 1970 (day 0) was a Thursday, which is 3 when Monday is 0.
    else if (it.weekday !== undefined && start !== null && (((start + 3) % 7) + 7) % 7 !== it.weekday)
      bad("weekday does not match the start date");
    if (it.last_checked !== undefined && it.last_checked !== null) {
      const c = dayNum(it.last_checked);
      if (c === null || c > today + 1) bad("last_checked must be a real date, not in the future");
    }

    if (it.town !== undefined && it.town !== null && !RESEARCH_TOWNS.includes(it.town)) bad("town is not one of the town codes");
    if (it.scope !== undefined && it.scope !== null && it.scope !== "montseny" && !RESEARCH_TOWNS.includes(it.scope))
      bad('scope must be a town code or "montseny"');
    if (!it.town && it.scope !== "montseny") bad('give a town, or scope "montseny" for park-wide items');

    let url = null;
    try {
      url = new URL(s("source_url"));
    } catch {
      /* reported below */
    }
    if (!url || url.protocol !== "https:" || url.username || url.password || s("source_url").length > 2000)
      bad("source_url must be a working https link to the primary source");

    if (!["confirmed", "expected", "cancelled"].includes(it.status)) bad("status must be confirmed, expected or cancelled");
    if (it.category === "sky") {
      if (it.type !== "seasonal") bad("sky items may only be seasonal nature notes (type seasonal)");
      if (it.status !== "expected") bad('seasonal items must have status "expected"');
      if (SKY_WORDS.test(`${s("title_en")} ${s("title_es")} ${s("title_original")} ${s("description_en")} ${s("description_es")}`))
        bad("looks like a sky event (moon, eclipse, meteors...): those come only from official sources");
    }
    if (PRICE.test(TEXT.map(s).join(" "))) bad("looks like a price or rate plan: never add prices");
  });
  return errors;
}

/** The event pages a weekly run must open: the distinct source pages of items not yet over, sorted. */
export function sourcePages(items, today) {
  const pages = new Set();
  for (const i of Array.isArray(items) ? items : []) {
    const end = i?.end ?? i?.start; // "end" may be left out for one-day items
    if (typeof end === "string" && end >= today && typeof i?.source_url === "string") pages.add(i.source_url);
  }
  return [...pages].sort();
}

export const CHECKED_LINE = /^Checked: (\d+) of (\d+) event pages opened, (\d+) of 23 town sites, park pages (yes|no)[ \t]*$/m;

/**
 * Checks the "Checked:" line of a weekly research commit message against the file it comes with.
 * null when the run shows it did the work, else the reason (one line) it is refused.
 */
export function checkedProblem(message, items, today, { share = 0.8, towns = 20 } = {}) {
  const m = CHECKED_LINE.exec(String(message ?? ""));
  if (!m) return 'The research has no "Checked:" line, so nothing shows its sources were opened. It was not loaded.';
  const [opened, listed, townSites] = [m[1], m[2], m[3]].map(Number);
  const need = Math.ceil(sourcePages(items, today).length * share);
  if (opened > listed || townSites > 23)
    return `The research's "Checked:" line does not add up (${m[0].slice(9, 120)}). It was not loaded.`;
  if (opened < need) return `The research opened ${opened} event pages; at least ${need} were needed. It was not loaded.`;
  if (townSites < towns)
    return `The research looked at ${townSites} of the 23 town sites; at least ${towns} were needed. It was not loaded.`;
  if (m[4] !== "yes") return "The research did not open the park's notice pages. It was not loaded.";
  return null;
}
