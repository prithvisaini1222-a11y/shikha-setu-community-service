import fs from 'node:fs';

const SEARCH_QUERIES = [
  'Class 7 Maths Ganita Prakash Part 2 Magnet Brains',
  'Class 7 Social Science Part 2 Exploring Society Magnet Brains',
  'Class 8 Maths Ganita Prakash Part 2 Magnet Brains',
  'Class 9 Maths Ganita Manjari Magnet Brains',
  'Class 9 Science Exploration Magnet Brains',
  'Class 9 English Kaveri Magnet Brains',
  'Class 9 Hindi Ganga Magnet Brains',
  'Class 9 Social Science Understanding Society Magnet Brains',
  'Class 9 Sanskrit Sharda Sharada Magnet Brains',
  'Class 10 Maths Previous Year Questions Magnet Brains',
  'Class 10 Science Previous Year Questions Magnet Brains',
  'Class 10 English Previous Year Questions Magnet Brains',
  'Class 10 Hindi Previous Year Questions Magnet Brains',
  'Class 10 Social Science Previous Year Questions Magnet Brains',
  'Class 10 Sanskrit Previous Year Questions Magnet Brains',
  'Class 10 First Flight Footprints Without Feet Magnet Brains',
  'Class 10 Hindi Kshitij Kritika Sparsh Sanchayan Magnet Brains',
];

async function findPlaylistsForQuery(q) {
  // Search YouTube directly restricted to playlists (sp=EgIQAw%253D%253D is Type: Playlist)
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAw%253D%253D`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  const html = await res.text();
  // Extract playlistRenderer items
  const items = [];
  const plRegex = /"playlistId":"(PL[a-zA-Z0-9_-]+)"[\s\S]*?"title":\{"simpleText":"([^"]+)"\}(?:[\s\S]*?"videoCount":"(\d+)")?/g;
  let m;
  const seen = new Set();
  while ((m = plRegex.exec(html)) !== null) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      items.push({ playlistId: m[1], title: m[2], videoCount: m[3] || '?' });
    }
  }
  return items.slice(0, 6);
}

async function run() {
  const results = {};
  for (const q of SEARCH_QUERIES) {
    const items = await findPlaylistsForQuery(q);
    results[q] = items;
    console.log(`\n🔍 ${q}`);
    for (const it of items) {
      console.log(`   [${it.playlistId}] (${it.videoCount} vids) ${it.title}`);
    }
  }
  fs.writeFileSync('scripts/discovered_playlists.json', JSON.stringify(results, null, 2));
}

run().catch(console.error);
