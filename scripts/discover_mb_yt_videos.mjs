import fs from 'node:fs';

// Search @MagnetBrainsEducation public channel for playlists & videos
const CHANNEL_QUERIES = [
  // Class 7 Part 2
  'Ganita Prakash Part 2 Class 7',
  'Exploring Society Class 7 Part 2',
  // Class 8 Part 2
  'Ganita Prakash Part 2 Class 8',
  'Fractions in Disguise Class 8',
  'Baudhayana Pythagoras Class 8',
  'Exploring Society Class 8 Part 2',
  // Class 9 2026-27
  'Class 9 Maths Ganita Manjari',
  'Class 9 Science Exploration',
  'Class 9 English Kaveri',
  'Class 9 Hindi Ganga',
  'Class 9 Social Science Understanding Society',
  'Class 9 Sanskrit Sharada',
  'Class 9 Sanskrit Sharda',
  // Class 10 PYQs
  'Class 10 Maths Previous Year Questions Solved',
  'Class 10 Science Previous Year Questions Solved',
  'Class 10 English Previous Year Questions Solved',
  'Class 10 Hindi Previous Year Questions',
  'Class 10 Social Science Previous Year Question Paper',
  'Class 10 Sanskrit Previous Year Question Paper',
  // Class 10 Core courses that had few videos (Hindi, English, Sanskrit)
  'Class 10 English First Flight Full Chapter',
  'Class 10 English Footprints Without Feet',
  'Class 10 Hindi Kshitij Full Chapter',
  'Class 10 Hindi Sparsh Sanchayan Full Chapter',
];

async function searchChannel(q) {
  const url = `https://www.youtube.com/@MagnetBrainsEducation/search?query=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  const html = await res.text();
  const playlists = new Map();
  const videos = new Map();

  // Extract ytInitialData JSON reliably
  const mData = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (mData) {
    try {
      const jsonStr = mData[1];
      // Walk for playlistRenderer or videoRenderer / lockupViewModel
      const plMatches = jsonStr.matchAll(/"playlistId":"(PL[a-zA-Z0-9_-]+)"/g);
      for (const pm of plMatches) playlists.set(pm[1], true);

      const vidRegex = /"videoId":"([a-zA-Z0-9_-]{11})","thumbnail".*?"title":\{"runs":\[\{"text":"([^"]+)"\}/g;
      for (const vm of jsonStr.matchAll(vidRegex)) {
        videos.set(vm[1], vm[2]);
      }
    } catch {}
  }

  return {
    playlists: [...playlists.keys()],
    videos: [...videos.entries()].slice(0, 12).map(([id, title]) => ({ id, title })),
  };
}

async function run() {
  const out = {};
  for (const q of CHANNEL_QUERIES) {
    try {
      const r = await searchChannel(q);
      out[q] = r;
      console.log(`✓ "${q}": ${r.playlists.length} playlists [${r.playlists.slice(0, 4).join(', ')}], ${r.videos.length} vids`);
      await new Promise(res => setTimeout(res, 250));
    } catch (e) {
      console.log(`✗ "${q}": ${e.message}`);
    }
  }
  fs.writeFileSync('scripts/channel_search_results.json', JSON.stringify(out, null, 2));
}

run();
