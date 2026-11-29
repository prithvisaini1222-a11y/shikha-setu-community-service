import fs from 'node:fs';

const COURSE_URLS = [
  'https://www.magnetbrains.com/courses/cbse-class-6th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-7th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-8th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-9th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-10th-full-video-course/',
  'https://www.magnetbrains.com/course/class-10th-previous-year-question-paper-solutions-full-video-course/',
];

async function inspectMagnetBrains() {
  for (const url of COURSE_URLS) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      });
      const html = await res.text();
      console.log(`\n=== ${url} => HTTP ${res.status} (${html.length} bytes) ===`);
      // Check if blocked by Cloudflare/challenge
      if (/cf-challenge|just a moment|captcha|turnstile/i.test(html)) {
        console.log('BLOCKED by anti-bot challenge — skipping');
        continue;
      }
      // Extract course links or playlist links
      const courseLinks = new Set();
      const linkRegex = /href="(https:\/\/www\.magnetbrains\.com\/course\/[^"]+)"/gi;
      let m;
      while ((m = linkRegex.exec(html)) !== null) {
        courseLinks.add(m[1]);
      }
      const ytPlaylists = new Set();
      const ytRegex = /list=(PL[a-zA-Z0-9_-]+)/g;
      while ((m = ytRegex.exec(html)) !== null) {
        ytPlaylists.add(m[1]);
      }
      console.log(`Found ${courseLinks.size} /course/ links, ${ytPlaylists.size} YouTube playlist IDs`);
      [...courseLinks].slice(0, 25).forEach(l => console.log('  course:', l));
      [...ytPlaylists].forEach(p => console.log('  ytPlaylist:', p));
    } catch (e) {
      console.log(`Error fetching ${url}:`, e.message);
    }
  }
}

inspectMagnetBrains();
