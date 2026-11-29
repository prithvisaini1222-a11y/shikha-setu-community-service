import fs from 'node:fs';

// Search channel directly for specific videos that were truncated past item 100 or not in a playlist
function parseDurationFromAria(label) {
  const match = label.match(/(\d+)\s*hours?(?:,\s*(\d+)\s*minutes?)?(?:,\s*(\d+)\s*seconds?)?|(\d+)\s*minutes?(?:,\s*(\d+)\s*seconds?)?|(\d+)\s*seconds?/i);
  if (!match) return { duration: '15m', durationSeconds: 900 };
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || match[4] || '0', 10);
  const seconds = parseInt(match[3] || match[5] || match[6] || '0', 10);
  const durationSeconds = hours * 3600 + minutes * 60 + seconds;
  const durationStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m ${seconds}s`;
  return { duration: durationStr, durationSeconds: Math.max(durationSeconds, 60) };
}

async function fetchPlaylistWithContinuation(playlistId) {
  const url = `https://www.youtube.com/playlist?list=${playlistId}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  const html = await res.text();
  const titleMatch = html.match(/<title>(.*?)<\/title>/);
  const plTitle = titleMatch ? titleMatch[1].replace(' - YouTube', '').trim() : '';

  const apiKeyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
  const apiKey = apiKeyMatch ? apiKeyMatch[1] : null;
  const ctxMatch = html.match(/"INNERTUBE_CONTEXT":(\{[\s\S]*?\}),"INNERTUBE_CONTEXT_CLIENT_NAME"/);

  const videos = [];
  const seen = new Set();

  function extractFromJsonOrHtml(chunk) {
    // Handle LOCKUP_CONTENT_TYPE_VIDEO and playlistVideoRenderer
    const r1 = /"contentId":"([a-zA-Z0-9_-]{11})","contentType":"LOCKUP_CONTENT_TYPE_VIDEO".*?"accessibilityContext":\{"label":"([^"]+)"\}/gs;
    let m;
    while ((m = r1.exec(chunk)) !== null) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        const { duration, durationSeconds } = parseDurationFromAria(m[2]);
        const title = m[2].replace(/\s*\d+\s*(?:hours?|minutes?|seconds?)(?:,\s*\d+\s*(?:minutes?|seconds?))*\s*$/i, '').trim();
        videos.push({ youtubeVideoId: m[1], title, duration, durationSeconds, position: videos.length + 1 });
      }
    }
    // Also fallback for playlistVideoRenderer JSON structure returned by continuation browse API
    const r2 = /"playlistVideoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]*?"title":\{"runs":\[\{"text":"([^"]+)"\}/g;
    while ((m = r2.exec(chunk)) !== null) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        videos.push({ youtubeVideoId: m[1], title: m[2], duration: '15m', durationSeconds: 900, position: videos.length + 1 });
      }
    }
  }

  extractFromJsonOrHtml(html);

  // Follow continuation tokens if > 100 items
  let contMatch = html.match(/"continuationCommand":\{"token":"([^"]+)"\}/);
  let hops = 0;
  while (contMatch && apiKey && hops < 5) {
    hops++;
    const token = contMatch[1];
    try {
      const bRes = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
        body: JSON.stringify({
          context: {
            client: { clientName: 'WEB', clientVersion: '2.20260101.00.00' }
          },
          continuation: token,
        }),
      });
      const bText = await bRes.text();
      const before = videos.length;
      extractFromJsonOrHtml(bText);
      contMatch = bText.match(/"continuationCommand":\{"token":"([^"]+)"\}/);
      if (videos.length === before) break;
    } catch (e) {
      console.warn('Continuation error:', e.message);
      break;
    }
  }

  return { playlistId, plTitle, count: videos.length, videos };
}

async function searchChannelSingleVideo(q) {
  const url = `https://www.youtube.com/@MagnetBrainsEducation/search?query=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  const html = await res.text();
  const vids = [];
  const seen = new Set();
  const mData = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (mData) {
    const r = /"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]*?"title":\{"runs":\[\{"text":"([^"]+)"\}[\s\S]*?"lengthText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"\}\},"simpleText":"([^"]+)"\}/g;
    let m;
    while ((m = r.exec(mData[1])) !== null) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        const { durationSeconds } = parseDurationFromAria(m[3]);
        vids.push({ youtubeVideoId: m[1], title: m[2], duration: m[4], durationSeconds });
      }
    }
  }
  return vids;
}

async function run() {
  // Playlists known to have >100 videos or new Class 9 / Class 10 playlists
  const PAGINATED_PLS = [
    // Class 6 updated
    { cls: 6, sub: 'Mathematics', book: 'Ganita Prakash', id: 'PLVLoWQFkZbhXK3eL0J9p3mZ8v4Y6hP-8P' }, // wait let's check Class 6 playlist IDs from class6 script first!
    // Class 7 & 8
    { cls: 7, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhUONdEiUdHSE-jXnwdDd1Gh' },
    { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond', id: 'PLVLoWQFkZbhVa0fULu_32vdXXf_7ZGhHz' },
    { cls: 8, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhVe8qLXRTrE6P4lF52LSNzY' },
    // Class 9 2026-27
    { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari', id: 'PLVLoWQFkZbhVQXzaqvepVOIo6qaBktSts' },
    { cls: 9, sub: 'Science', book: 'Exploration', id: 'PLVLoWQFkZbhWYsg90ByY5256bcotkWMQi' },
    { cls: 9, sub: 'Social Science', book: 'Understanding Society: India and Beyond', id: 'PLEmUj_PmJ5oA' },
    // Class 10
    { cls: 10, sub: 'Mathematics', book: 'NCERT Mathematics', id: 'PLVLoWQFkZbhWKEdwnxAMWbVWE16zqNWAv' },
    { cls: 10, sub: 'Science', book: 'NCERT Science (Complete)', id: 'PLVLoWQFkZbhUsgGOhJ4d0x5Ya9dT_W-7A' },
    { cls: 10, sub: 'Science', book: 'Physics - Light & Electricity', id: 'PLVLoWQFkZbhXAipqg8dmzLQOED1uxgUTx' },
    { cls: 10, sub: 'Social Science', book: 'History (India & Contemporary World II)', id: 'PLVLoWQFkZbhXJMA8ncxvxljn3dcyVLc4H' },
    { cls: 10, sub: 'Hindi (Course B)', book: 'Sparsh & Sanchayan Part 2', id: 'PLVLoWQFkZbhUYLCZUIrHtbajXH6DLMrMa' },
  ];

  const paginatedResults = {};
  for (const p of PAGINATED_PLS) {
    try {
      const r = await fetchPlaylistWithContinuation(p.id);
      paginatedResults[p.id] = { ...p, ...r };
      console.log(`C${p.cls} ${p.sub} (${p.id}) => ${r.count} videos fetched (title: ${r.plTitle})`);
    } catch (e) {
      console.log(`Err ${p.id}:`, e.message);
    }
  }

  // Search channel specifically for SST & Sanskrit & English PYQs from sample_course_pyq.html
  const PYQ_SEARCHES = [
    { sub: 'PYQ-Social Science', q: 'Class 10 Social Science Previous Year Question Paper 2023 Set 1 Solved' },
    { sub: 'PYQ-Social Science', q: 'Class 10 Social Science Previous Year Question Paper 2022 2021 2020 Solved' },
    { sub: 'PYQ-Sanskrit', q: 'Class 10 Sanskrit Previous Year Question Paper 2021 2020 Solved' },
    { sub: 'PYQ-English', q: 'Class 10 English CBSE 2019 2018 2017 2016 Previous Year Questions Set 1 Solved' },
    { sub: 'PYQ-Hindi', q: 'Class 10 Hindi Previous Year Questions 2022 2021 2020 2019 2018 Course B' },
    // Also Class 8 SST Part 2 and Class 9 Hindi Ganga / Sanskrit Sharada if any missed
    { sub: 'C8-SST-P2', q: 'World Geography Some Glimpses Class 8 Social Science Exploring Society' },
    { sub: 'C8-SST-P2', q: 'Exploring Society India and Beyond Part 2 Class 8 Social Science' },
    { sub: 'C6-Math-P8', q: 'Playing with Constructions Symmetry The Other Side of Zero Class 6 Maths Ganita Prakash' },
    { sub: 'C6-SST-11', q: 'Grassroots Democracy Part 2 Rural Urban Class 6 Social Science' },
  ];

  const pyqExtra = {};
  for (const ps of PYQ_SEARCHES) {
    const vids = await searchChannelSingleVideo(ps.q);
    pyqExtra[ps.q] = vids;
    console.log(`Search [${ps.sub}] "${ps.q}" => ${vids.length} vids`);
    vids.slice(0, 5).forEach(v => console.log(`   ${v.youtubeVideoId} | ${v.duration} | ${v.title}`));
    await new Promise(res => setTimeout(res, 200));
  }

  fs.writeFileSync('scripts/paginated_and_pyq_videos.json', JSON.stringify({ paginatedResults, pyqExtra }, null, 2));
}

run();
