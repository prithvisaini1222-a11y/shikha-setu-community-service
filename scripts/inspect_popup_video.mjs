import fs from 'node:fs';

const html = fs.readFileSync('scripts/sample_course_gp1.html', 'utf8');
const idx = html.indexOf('function popup_video');
if (idx !== -1) {
  console.log('=== popup_video JS ===\n', html.slice(idx, idx + 2500));
} else {
  const idx2 = html.indexOf('popup_video');
  console.log('=== popup_video ref ===\n', html.slice(idx2, idx2 + 1500));
  // Search all occurrences
  const matches = [...html.matchAll(/popup_video/g)];
  console.log('Total occurrences:', matches.length);
  matches.slice(-5).forEach(m => {
    console.log('---', html.slice(Math.max(0, m.index - 100), m.index + 600));
  });
}

// Parse all accordions and lessons from gp1 and pyq
for (const file of ['scripts/sample_course_gp1.html', 'scripts/sample_course_pyq.html']) {
  const h = fs.readFileSync(file, 'utf8');
  console.log(`\n=== ACCORDIONS IN ${file} ===`);
  const parts = h.split('<div class="accordion_custom"');
  parts.slice(1).forEach((p, idx) => {
    const titleMatch = p.match(/<span class="acc-left"[^>]*>(?:<span[^>]*><\/span>)?([\s\S]*?)<\/span>/);
    const countMatch = p.match(/<span class="nol acc-right"[^>]*>([\s\S]*?)<\/span>/);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '?';
    const count = countMatch ? countMatch[1].trim() : '?';
    console.log(`  [${idx+1}] ${title} (${count})`);
    const lessons = [...p.matchAll(/class="lesson-left"[^>]*post-id\s*="([^"]+)"[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/span>/g)];
    lessons.forEach((l, li) => {
      console.log(`     - (${l[2]}) [post:${l[1]}] ${l[3].trim()}`);
    });
  });
}
