// يبني data/prep/grammar/index.json من ملفات الصفوف الموجودة
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const dir = process.argv[2] || "/workspace/prep-out/data/prep/grammar";
const grades = ["prep1", "prep2", "prep3"];
const lessons = {};
const gradesOut = [];
for (const g of grades) {
  const p = `${dir}/${g}.json`;
  if (!existsSync(p)) continue;
  const j = JSON.parse(readFileSync(p, "utf8"));
  gradesOut.push({ id: j.grade.id, title_ar: j.grade.title_ar, rules: (j.rules || []).length });
  for (const r of j.rules || []) {
    if (!r.lesson_id) continue;
    (lessons[r.lesson_id] = lessons[r.lesson_id] || []).push({ id: r.id, title_ar: r.title_ar, title_en: r.title_en });
  }
}
const out = {
  schema_version: "1.0",
  note_ar: "مولّد من ملفات الصفوف (build-index.mjs). لا تعدّله بإيدك.",
  grades: gradesOut,
  lessons,
};
writeFileSync(`${dir}/index.json`, JSON.stringify(out, null, 1) + "\n");
console.log("lessons:", Object.keys(lessons).length, "grades:", gradesOut.map(g => g.id + "=" + g.rules).join(" "));
