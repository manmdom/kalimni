// يبني قسم «نقاط القواعد الأخرى» من بيانات دروس المنهج، للدروس اللي ما عندهاش ورقة كاملة
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const SRC = "/workspace/prep/data/prep";
const OUT = "/workspace/prep-out/data/prep/grammar";
const grades = { prep1: "أولى إعدادي", prep2: "ثانية إعدادي", prep3: "ثالثة إعدادي" };
for (const g of Object.keys(grades)) {
  const files = readdirSync(SRC).filter((f) => f.startsWith(g + "-") && f.endsWith(".json"));
  const covered = new Set();
  const outPath = `${OUT}/${g}.json`;
  const gradeJson = JSON.parse(readFileSync(outPath, "utf8"));
  for (const r of gradeJson.rules || []) if (r.lesson_id) covered.add(r.lesson_id);

  const units = new Map();
  for (const f of files) {
    const j = JSON.parse(readFileSync(`${SRC}/${f}`, "utf8"));
    const L = j.lesson || {};
    if (!L.id || covered.has(L.id)) continue;
    const pts = (L.grammar || []).map((x) => x.point).filter(Boolean);
    if (!pts.length) continue;
    const u = j.unit || {};
    const key = u.order || 0;
    if (!units.has(key)) units.set(key, { unit: key, title_ar: u.title_ar || "", points: [] });
    for (const p of pts) units.get(key).points.push({ point_ar: p, lesson_code: L.code, lesson_id: L.id });
  }
  gradeJson.extra = [...units.values()].sort((a, b) => a.unit - b.unit);
  writeFileSync(outPath, JSON.stringify(gradeJson, null, 1) + "\n");
  const n = gradeJson.extra.reduce((s, u) => s + u.points.length, 0);
  console.log(g, "units:", gradeJson.extra.length, "points:", n);
}
