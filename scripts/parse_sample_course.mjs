import fs from 'node:fs';

for (const file of ['scripts/sample_course_gp1.html', 'scripts/sample_course_pyq.html']) {
  const html = fs.readFileSync(file, 'utf8');
  console.log(`\n==================== ${file} ====================`);
  // Extract accordion sections and lesson_link elements
  const idx = html.indexOf('accordion_custom');
  if (idx !== -1) {
    console.log('Snippet around first accordion_custom:\n', html.slice(Math.max(0, idx - 200), idx + 2500));
  }
  const links = [...html.matchAll(/<a[^>]+class="[^"]*lesson_link[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  console.log(`Total lesson_links: ${links.length}`);
  links.slice(0, 15).forEach((m, i) => {
    const cleanText = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    console.log(`  [${i+1}] href=${m[1]} | text="${cleanText}"`);
  });
}
