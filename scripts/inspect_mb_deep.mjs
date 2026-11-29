import fs from 'node:fs';

const COURSE_URLS = [
  'https://www.magnetbrains.com/courses/cbse-class-6th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-7th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-8th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-9th-full-video-course/',
  'https://www.magnetbrains.com/courses/cbse-class-10th-full-video-course/',
];

async function run() {
  const allByClass = {};
  for (const url of COURSE_URLS) {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36'
      }
    });
    const html = await res.text();
    const links = new Set();
    const re = /href="(https:\/\/www\.magnetbrains\.com\/course\/[^"]+)"/gi;
    let m;
    while ((m = re.exec(html)) !== null) links.add(m[1]);
    allByClass[url] = [...links];
    console.log(`\n=== ${url} (${links.size} courses) ===`);
    for (const l of links) console.log(' ', l);
  }

  // Also inspect a specific course page structure (Class 8 Ganita Prakash Part 1 & Class 10 PYQ)
  const sampleCourses = [
    'https://www.magnetbrains.com/course/class-10th-previous-year-question-paper-solutions-full-video-course/',
  ];
  // Find Class 8 Ganita Prakash from links
  const c8 = allByClass['https://www.magnetbrains.com/courses/cbse-class-8th-full-video-course/'] || [];
  const gp1 = c8.find(l => l.includes('ganita-prakash'));
  if (gp1) sampleCourses.unshift(gp1);

  for (const cu of sampleCourses) {
    const res = await fetch(cu, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' }
    });
    const html = await res.text();
    const ytLinks = [...html.matchAll(/https:\/\/(?:www\.)?youtube\.com\/(?:watch\?v=|playlist\?list=|embed\/)([a-zA-Z0-9_-]+)/g)].map(m => m[0]);
    const lessonMatches = [...html.matchAll(/data-course[^"]*|ld-item-name[^>]*>([^<]+)</g)].slice(0, 20).map(m => m[1] || m[0]);
    console.log(`\n=== SAMPLE COURSE: ${cu} (len=${html.length}) ===`);
    console.log('YouTube refs found:', [...new Set(ytLinks)].slice(0, 20));
    console.log('Lesson snippets:', lessonMatches);
    // Check if there are curriculum chapter/lesson markers
    const tut = [...html.matchAll(/class="[^"]*(?:tutor|course-content|lesson|curriculum|accordion|topic)[^"]*"/gi)].slice(0, 15).map(m => m[0]);
    console.log('DOM classes sample:', [...new Set(tut)]);
    fs.writeFileSync(`scripts/sample_course_${cu.includes('previous') ? 'pyq' : 'gp1'}.html`, html);
  }
}

run().catch(console.error);
