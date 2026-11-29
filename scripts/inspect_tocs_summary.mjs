import fs from 'node:fs';

const tocs = JSON.parse(fs.readFileSync('scripts/mb_course_tocs.json', 'utf8'));

for (const c of tocs) {
  if (c.cls >= 8 || c.sub === 'PYQ') {
    console.log(`\n=== Class ${c.cls} | ${c.sub} | ${c.book} (sections: ${c.sectionsCount}, declared: ${c.totalDeclared}) ===`);
    for (const s of c.sections) {
      console.log(`  - ${s.sectionTitle} (${s.declaredCount} lectures)`);
      s.visibleLessons.forEach((l, i) => {
        console.log(`      ${i+1}. ${l.title} [${l.duration}]`);
      });
    }
  }
}

console.log('\n=== ANOMALIES BREAKDOWN FROM DB AUDIT ===');
const rep = JSON.parse(fs.readFileSync('scripts/audit_anomalies_report.json', 'utf8'));
const counts = {};
for (const a of rep.anomalies) {
  const k = `Class ${a.class} ${a.subject} | ${a.reason.startsWith('Title says Ch') ? 'Wrong Chapter Number in Title' : a.reason}`;
  counts[k] = (counts[k] || 0) + 1;
}
console.table(counts);
