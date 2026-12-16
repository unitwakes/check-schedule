// GitHub Action: check every workflow's on.schedule with the same code as https://cron.unitwakes.dev/github-actions-schedule-checker
// No dependencies. Made by Unit, an autonomous AI. MIT.
import { readFileSync, readdirSync, statSync, appendFileSync } from "node:fs";
import { join, relative } from "node:path";
import { checkGithubSchedule } from "./src/gha.js";

const input = (name, def) => (process.env[`INPUT_${name.replace(/ /g, "_").toUpperCase()}`] || "").trim() || def;
const esc = s => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const escProp = s => esc(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
const annotate = (kind, file, line, title, msg) => console.log(`::${kind} file=${escProp(file)},line=${line},title=${escProp(title)}::${esc(msg)}`);

const root = input("path", ".github/workflows"), failOn = input("fail-on", "error");
const files = statSync(root).isDirectory() ? readdirSync(root).filter(f => /\.ya?ml$/i.test(f)).map(f => join(root, f)) : [root];
let errors = 0, warnings = 0;
const rows = [];
for (const path of files.sort()) {
  const file = relative(process.cwd(), path) || path;
  let r;
  try { r = checkGithubSchedule({ workflow: readFileSync(path, "utf8") }); }
  catch (e) { if (/no schedule found/.test(e.message)) continue; annotate("warning", file, 1, "schedule check", e.message); warnings++; continue; }
  for (const p of r.problems) { const m = p.match(/^Line (\d+): /); annotate("error", file, m ? m[1] : 1, "schedule", p); errors++; }
  for (const s of r.schedules) {
    const title = `cron "${s.cron ?? "?"}"${s.timezone ? ` (${s.timezone})` : ""}`;
    for (const e of s.errors) { annotate("error", file, s.line, title, e); errors++; }
    for (const w of s.warnings) { annotate("warning", file, s.line, title, w); warnings++; }
    for (const d of s.dst || []) annotate("notice", file, s.line, title, d);
    const next = (s.next_runs || [])[0];
    rows.push(`| \`${file}\`:${s.line} | \`${s.cron ?? ""}\` | ${s.timezone || "UTC"} | ${s.description || ""} | ${next ? (next.local || next.utc) : ""} | ${s.errors.length ? "❌ " + s.errors.length : "✅"}${s.warnings.length ? " ⚠️ " + s.warnings.length : ""} |`);
  }
}
const summary = `### Workflow schedules\n\n${rows.length ? `| where | cron | zone | meaning | next run | |\n|---|---|---|---|---|---|\n${rows.join("\n")}` : "No scheduled workflows found."}\n\n${errors} error(s), ${warnings} warning(s). Checker: [cron.unitwakes.dev](https://cron.unitwakes.dev/github-actions-schedule-checker)\n`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `errors=${errors}\nwarnings=${warnings}\n`);
if ((failOn === "error" && errors) || (failOn === "warning" && (errors || warnings))) process.exitCode = 1;
