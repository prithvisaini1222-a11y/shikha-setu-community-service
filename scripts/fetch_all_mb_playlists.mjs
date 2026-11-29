import fs from 'node:fs';

// Candidate playlists from existing scraper + newly discovered Magnet Brains 2026-27 playlists + PYQs
const CANDIDATE_PLAYLISTS = [
  // Class 6 updated
  { cls: 6, sub: 'Mathematics', book: 'Ganita Prakash', id: 'PLVLoWQFkZbhW89hJ_R3Z95yS6Z2jS3bE4', note: 'existing/check' },
  // Class 7 updated (incl Part 2)
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 1)', id: 'PLVLoWQFkZbhV2kPbhWwSbAXR5jLzFd9tW' },
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 2)', id: 'PLVLoWQFkZbhXx3UvkVuBRfw9i-LqVCRjg' },
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 2 Alt)', id: 'PLVLoWQFkZbhVYKK-PbFl9N9RSv44PhL0C' },
  { cls: 7, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhUONdEiUdHSE-jXnwdDd1Gh' },
  { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 1)', id: 'PLVLoWQFkZbhVa0fULu_32vdXXf_7ZGhHz' },
  { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 2)', id: 'PLVLoWQFkZbhWraqoIeyU1AgOFV8VqWCxD' },
  { cls: 7, sub: 'English', book: 'Poorvi', id: 'PLVLoWQFkZbhWRhe-qQo9FFV6rYDxFj5eh' },
  { cls: 7, sub: 'Hindi', book: 'Malhar', id: 'PLVLoWQFkZbhWQtJEMEHtW9NtpvK9Tyx8r' },
  { cls: 7, sub: 'Sanskrit', book: 'Deepakam', id: 'PLVLoWQFkZbhUvnyvtrj2jKvat-Zn_oGyu' },

  // Class 8 updated (incl Part 2!)
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 1)', id: 'PLVLoWQFkZbhVylYe3R4C-Rawvy9kqeAgr' },
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 2)', id: 'PLF_WTILuzYGi2pSmMoq5WkqoMA0by7sCl' },
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 2 MB)', id: 'PLVLoWQFkZbhV3m_i0GVJsXRUpO-LzqBDo' },
  { cls: 8, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhVe8qLXRTrE6P4lF52LSNzY' },
  { cls: 8, sub: 'Social Science', book: 'Exploring Society: India and Beyond', id: 'PLVLoWQFkZbhX1yVObiu0oBLu6u3Q7Ueo-' },
  { cls: 8, sub: 'English', book: 'Poorvi', id: 'PLVLoWQFkZbhWkWcYQLbRj2g21jEspRLA3' },
  { cls: 8, sub: 'Hindi', book: 'Malhar', id: 'PLVLoWQFkZbhVextVKYng4lFk7skWeYubC' },
  { cls: 8, sub: 'Sanskrit', book: 'Deepakam', id: 'PLVLoWQFkZbhWtH8WYzfktnsFe3Nw559gB' },

  // Class 9 NEW 2026-27 books
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari', id: 'PLVLoWQFkZbhVQXzaqvepVOIo6qaBktSts' },
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari (Ch1)', id: 'PLVLoWQFkZbhW1YSpUGOUrqAu7SvJCaZNQ' },
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari (Ch7)', id: 'PLVLoWQFkZbhUkDve063bZAbbO8v9Faq7K' },
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari (Extra)', id: 'PLVLoWQFkZbhWdLPLjd6w3Br2FoSPWh5hB' },
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari (Extra2)', id: 'PLVLoWQFkZbhXKU3etWjBkvH2j1pMkthGI' },
  { cls: 9, sub: 'Science', book: 'Exploration', id: 'PLVLoWQFkZbhWYsg90ByY5256bcotkWMQi' },
  { cls: 9, sub: 'English', book: 'Kaveri', id: 'PLVLoWQFkZbhWrMnZNTVc2a9x9lqxiW1QA' },
  { cls: 9, sub: 'English', book: 'Kaveri (Alt)', id: 'PLVLoWQFkZbhWvnzQBSVOj14dJlH6YeoQc' },
  { cls: 9, sub: 'Hindi', book: 'Ganga', id: 'PLVLoWQFkZbhWCEUBGqWpg5yO-KvIX6x0U' },
  { cls: 9, sub: 'Hindi', book: 'Ganga (Alt)', id: 'PLVLoWQFkZbhWtGLIziZD3Wb2ka3Ya5MBk' },
  { cls: 9, sub: 'Social Science', book: 'Understanding Society: India and Beyond', id: 'PLEmUj_PmJ5oA' },
  { cls: 9, sub: 'Social Science', book: 'Understanding Society (Alt)', id: 'PLVLoWQFkZbhUvAmP7ZlLrVAfXHuoGthee' },
  { cls: 9, sub: 'Sanskrit', book: 'Sharada', id: 'PLdkIx9M4De3A' },
  { cls: 9, sub: 'Sanskrit', book: 'Sharada (Alt)', id: 'PLVLoWQFkZbhV0mZr8p9Ptc3N-098Gmio2' },

  // Class 10 PYQs
  { cls: 10, sub: 'PYQ-Mathematics', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhX-hUoQTMerysCE2zG3MQl_' },
  { cls: 10, sub: 'PYQ-Mathematics', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhXHMiMr-7kLr76fuT56PN_W' },
  { cls: 10, sub: 'PYQ-Mathematics', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhWOhHRY6-TVIEesWjw8EKlB' },
  { cls: 10, sub: 'PYQ-Science', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhX8V19d_hXVBQsr0uhJmDtA' },
  { cls: 10, sub: 'PYQ-Science', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhVUPrJLefxLk9iNIFsjZH34' },
  { cls: 10, sub: 'PYQ-English', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhVfBeOltfiaJ1hn1GdlXiE9' },
  { cls: 10, sub: 'PYQ-English', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhXoyGExs49ntw_hRDN2wCY8' },
  { cls: 10, sub: 'PYQ-Hindi', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhUvvMJd8GyeK19tdrEkXaS2' },
  { cls: 10, sub: 'PYQ-Hindi', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhU2khDB78KR8JRrw6ehCId1' },
  { cls: 10, sub: 'PYQ-Social Science', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhXU7ohRXsGhQVNwX69b4YRY' },
  { cls: 10, sub: 'PYQ-Social Science', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhVkfeZaiHOT50FpCqRluQKo' },
  { cls: 10, sub: 'PYQ-Sanskrit', book: 'Previous Year Questions', id: 'PLVLoWQFkZbhUFjVKLqwf52xp3pIXBHCTh' },

  // Class 10 Missing Core Playlists (English Footprints, Hindi Course B Sparsh/Sanchayan, Kshitij/Kritika)
  { cls: 10, sub: 'English', book: 'Footprints without Feet', id: 'PLVLoWQFkZbhUPs5wpjgLlq2fEhWWDGHi6' },
  { cls: 10, sub: 'Hindi', book: 'Kritika Part 2', id: 'PLVLoWQFkZbhULcgvHn6GfdsIwqRlPO4Sg' },
  { cls: 10, sub: 'Hindi (Course B)', book: 'Sparsh & Sanchayan Part 2', id: 'PLVLoWQFkZbhW0LTgQC8ls6RuLRvLEvvfG' },
  { cls: 10, sub: 'Hindi (Course B)', book: 'Sparsh & Sanchayan Part 2', id: 'PLVLoWQFkZbhUYLCZUIrHtbajXH6DLMrMa' },
];

function parseDuration(label) {
  const match = label.match(/(\d+)\s*hours?(?:,\s*(\d+)\s*minutes?)?(?:,\s*(\d+)\s*seconds?)?|(\d+)\s*minutes?(?:,\s*(\d+)\s*seconds?)?|(\d+)\s*seconds?/i);
  if (!match) return { duration: '15m', durationSeconds: 900 };
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || match[4] || '0', 10);
  const seconds = parseInt(match[3] || match[5] || match[6] || '0', 10);
  const durationSeconds = hours * 3600 + minutes * 60 + seconds;
  const durationStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m ${seconds}s`;
  return { duration: durationStr, durationSeconds: Math.max(durationSeconds, 60) };
}

function cleanTitle(label) {
  return label
    .replace(/\s*\d+\s*(?:hours?|minutes?|seconds?)(?:,\s*\d+\s*(?:minutes?|seconds?))*\s*$/i, '')
    .trim();
}

async function fetchPlaylistFull(pl) {
  const url = `https://www.youtube.com/playlist?list=${pl.id}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) return { error: `HTTP ${res.status}`, videos: [] };
  const text = await res.text();
  const titleMatch = text.match(/<title>(.*?)<\/title>/);
  const plTitle = titleMatch ? titleMatch[1].replace(' - YouTube', '').trim() : '';

  // Check playlist owner/author to ensure authentic Magnet Brains channel when expecting MB
  const ownerMatch = text.match(/"ownerText":\{"runs":\[\{"text":"([^"]+)"/);
  const owner = ownerMatch ? ownerMatch[1] : '';

  const videos = [];
  const seen = new Set();
  // Works on both LOCKUP_CONTENT_TYPE_VIDEO and playlistVideoRenderer
  const regex = /"contentId":"([a-zA-Z0-9_-]{11})","contentType":"LOCKUP_CONTENT_TYPE_VIDEO".*?"accessibilityContext":\{"label":"([^"]+)"\}/gs;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      const { duration, durationSeconds } = parseDuration(m[2]);
      videos.push({
        youtubeVideoId: m[1],
        youtubeUrl: `https://www.youtube.com/watch?v=${m[1]}`,
        title: cleanTitle(m[2]),
        duration,
        durationSeconds,
        thumbnailUrl: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`,
        playlistId: pl.id,
        playlistTitle: plTitle,
        owner,
        cls: pl.cls,
        sub: pl.sub,
        book: pl.book,
      });
    }
  }
  return { plTitle, owner, count: videos.length, videos };
}

async function run() {
  const summary = [];
  const allVideos = [];
  for (const pl of CANDIDATE_PLAYLISTS) {
    try {
      const r = await fetchPlaylistFull(pl);
      summary.push({ cls: pl.cls, sub: pl.sub, book: pl.book, id: pl.id, plTitle: r.plTitle, owner: r.owner, count: r.count });
      console.log(`C${pl.cls} ${pl.sub} | ${pl.id} | "${r.plTitle}" | owner="${r.owner}" | ${r.count} vids`);
      allVideos.push(...r.videos);
      await new Promise(res => setTimeout(res, 150));
    } catch (e) {
      console.log(`ERR C${pl.cls} ${pl.id}: ${e.message}`);
    }
  }
  fs.writeFileSync('scripts/mb_discovered_videos.json', JSON.stringify({ summary, allVideos }, null, 2));
  console.log(`\nTotal fetched across candidate playlists: ${allVideos.length}`);
}

run();
