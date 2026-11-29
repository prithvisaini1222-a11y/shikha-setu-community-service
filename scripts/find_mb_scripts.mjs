import fs from 'node:fs';

const html = fs.readFileSync('scripts/sample_course_gp1.html', 'utf8');
// Find script tags or inline functions referencing popup_video or show_more
const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"[^>]*>/gi)].map(m => m[1]);
console.log('External scripts matching magnetbrains / custom:', scripts.filter(s => s.includes('magnetbrains') && !s.includes('wp-includes')));

const inlineScripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(m => m[1])
  .filter(s => s.includes('popup_video') || s.includes('show_more') || s.includes('ajax'));
console.log('Matching inline scripts count:', inlineScripts.length);
inlineScripts.forEach((s, i) => console.log(`--- Inline #${i+1} ---\n`, s.slice(0, 1500)));
