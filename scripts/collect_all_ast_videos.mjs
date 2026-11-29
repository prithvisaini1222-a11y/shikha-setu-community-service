import fs from 'node:fs';

function walk(node, fn) {
  if (!node || typeof node !== 'object') return;
  fn(node);
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) walk(node[i], fn);
  } else {
    const vals = Object.values(node);
    for (let i = 0; i < vals.length; i++) walk(vals[i], fn);
  }
}

function parseDurationText(txt = '') {
  if (/^\d+(?::\d{2}){1,2}$/.test(txt.trim())) {
    const parts = txt.trim().split(':').map(Number);
    let secs = 0;
    if (parts.length === 3) secs = parts[0] * 3600 + parts[1] * 60 + parts[2];
    else if (parts.length === 2) secs = parts[0] * 60 + parts[1];
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const durationStr = h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`;
    return { duration: durationStr, durationSeconds: Math.max(secs, 30) };
  }
  const match = txt.match(/(\d+)\s*hours?(?:,\s*(\d+)\s*minutes?)?(?:,\s*(\d+)\s*seconds?)?|(\d+)\s*minutes?(?:,\s*(\d+)\s*seconds?)?|(\d+)\s*seconds?/i);
  if (!match) return { duration: '15m', durationSeconds: 900 };
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || match[4] || '0', 10);
  const seconds = parseInt(match[3] || match[5] || match[6] || '0', 10);
  const durationSeconds = hours * 3600 + minutes * 60 + seconds;
  const durationStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m ${seconds}s`;
  return { duration: durationStr, durationSeconds: Math.max(durationSeconds, 30) };
}

function extractItemsAST(root) {
  const videos = [];
  const continuations = [];
  const seen = new Set();

  walk(root, (o) => {
    if (o.lockupViewModel && o.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
      const lvm = o.lockupViewModel;
      const vid = lvm.contentId;
      if (vid && !seen.has(vid)) {
        seen.add(vid);
        const title = lvm.metadata?.lockupMetadataViewModel?.title?.content || '';
        let durText = '15m';
        walk(lvm.contentImage, (imgNode) => {
          if (imgNode.thumbnailBadgeViewModel?.text && /\d+:\d+/.test(imgNode.thumbnailBadgeViewModel.text)) {
            durText = imgNode.thumbnailBadgeViewModel.text.trim();
          }
        });
        const { duration, durationSeconds } = parseDurationText(durText);
        videos.push({ youtubeVideoId: vid, title: title.trim(), duration, durationSeconds });
      }
    } else if (o.playlistVideoRenderer && o.playlistVideoRenderer.videoId) {
      const r = o.playlistVideoRenderer;
      if (!seen.has(r.videoId)) {
        seen.add(r.videoId);
        const title = r.title?.runs?.map(x => x.text).join('') || r.title?.simpleText || '';
        const durText = r.lengthText?.simpleText || '15m';
        const { duration, durationSeconds } = parseDurationText(durText);
        videos.push({ youtubeVideoId: r.videoId, title: title.trim(), duration, durationSeconds });
      }
    } else if (o.videoRenderer && o.videoRenderer.videoId) {
      const r = o.videoRenderer;
      if (!seen.has(r.videoId)) {
        seen.add(r.videoId);
        const title = r.title?.runs?.map(x => x.text).join('') || r.title?.simpleText || '';
        const durText = r.lengthText?.simpleText || r.lengthText?.accessibility?.accessibilityData?.label || '15m';
        const { duration, durationSeconds } = parseDurationText(durText);
        videos.push({ youtubeVideoId: r.videoId, title: title.trim(), duration, durationSeconds });
      }
    } else if (o.continuationCommand?.token) {
      continuations.push(o.continuationCommand.token);
    }
  });
  return { videos, continuations };
}

async function fetchPlaylistFull(pl) {
  const url = `https://www.youtube.com/playlist?list=${pl.id}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) return { ...pl, plTitle: '', count: 0, videos: [] };
  const html = await res.text();
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) return { ...pl, plTitle: '', count: 0, videos: [] };
  const ytData = JSON.parse(m[1]);
  const apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
  const clientVersion = html.match(/"clientVersion":"([^"]+)"/)?.[1] || '2.20260101.00.00';
  const plTitle = ytData?.metadata?.playlistMetadataRenderer?.title || '';

  const allVideos = [];
  const seen = new Set();

  let page = extractItemsAST(ytData);
  for (const v of page.videos) {
    if (!seen.has(v.youtubeVideoId)) {
      seen.add(v.youtubeVideoId);
      allVideos.push({
        ...v,
        youtubeUrl: `https://www.youtube.com/watch?v=${v.youtubeVideoId}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${v.youtubeVideoId}/hqdefault.jpg`,
        playlistId: pl.id,
        playlistPosition: allVideos.length + 1,
        cls: pl.cls,
        sub: pl.sub,
        book: pl.book,
        edition: pl.edition || 'CURRENT_2026_27',
        isPyq: Boolean(pl.isPyq),
        sourceCourse: pl.book,
      });
    }
  }

  let token = page.continuations[0];
  let hops = 0;
  while (token && apiKey && hops < 10) {
    hops++;
    const bRes = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36',
      },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion } },
        continuation: token,
      }),
    });
    if (!bRes.ok) break;
    const bJson = await bRes.json();
    const next = extractItemsAST(bJson);
    let added = 0;
    for (const v of next.videos) {
      if (!seen.has(v.youtubeVideoId)) {
        seen.add(v.youtubeVideoId);
        allVideos.push({
          ...v,
          youtubeUrl: `https://www.youtube.com/watch?v=${v.youtubeVideoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${v.youtubeVideoId}/hqdefault.jpg`,
          playlistId: pl.id,
          playlistPosition: allVideos.length + 1,
          cls: pl.cls,
          sub: pl.sub,
          book: pl.book,
          edition: pl.edition || 'CURRENT_2026_27',
          isPyq: Boolean(pl.isPyq),
          sourceCourse: pl.book,
        });
        added++;
      }
    }
    token = next.continuations[0];
    if (added === 0) break;
    await new Promise(r => setTimeout(r, 120));
  }

  return { ...pl, plTitle, count: allVideos.length, videos: allVideos };
}

async function searchChannelAST(q) {
  const url = `https://www.youtube.com/@MagnetBrainsEducation/search?query=${encodeURIComponent(q)}`;
  const html = await (await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36' }
  })).text();
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) return [];
  const ytData = JSON.parse(m[1]);
  return extractItemsAST(ytData).videos;
}

const PLAYLISTS = [
  // CLASS 6 (2026-27)
  { cls: 6, sub: 'Mathematics', book: 'Ganita Prakash', id: 'PLVLoWQFkZbhXtzCDZyMgSOfiF7UfFbDbI' },
  { cls: 6, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhW47wzJZJ6mkN_K9jeiAFhK' },
  { cls: 6, sub: 'Social Science', book: 'Exploring Society: India and Beyond', id: 'PLVLoWQFkZbhW-dCeym7BoXL-2GkHtCmDH' },
  { cls: 6, sub: 'English', book: 'Poorvi', id: 'PLVLoWQFkZbhXZR7XTj50m_D3xDjKjx2Ky' },
  { cls: 6, sub: 'Hindi', book: 'Malhar', id: 'PLVLoWQFkZbhXfhBhPbeSQearcURYl46Oh' },
  { cls: 6, sub: 'Sanskrit', book: 'Deepakam', id: 'PLVLoWQFkZbhV7o_4v_HIXJ0TYo3_g2Uj5' },

  // CLASS 7 (2026-27 Part 1 & Part 2)
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 1)', id: 'PLVLoWQFkZbhV2kPbhWwSbAXR5jLzFd9tW' },
  { cls: 7, sub: 'Mathematics', book: 'Ganita Prakash (Part 2)', id: 'PLVLoWQFkZbhXx3UvkVuBRfw9i-LqVCRjg' },
  { cls: 7, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhUONdEiUdHSE-jXnwdDd1Gh' },
  { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 1)', id: 'PLVLoWQFkZbhVa0fULu_32vdXXf_7ZGhHz' },
  { cls: 7, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 2)', id: 'PLVLoWQFkZbhWraqoIeyU1AgOFV8VqWCxD' },
  { cls: 7, sub: 'English', book: 'Poorvi', id: 'PLVLoWQFkZbhWRhe-qQo9FFV6rYDxFj5eh' },
  { cls: 7, sub: 'Hindi', book: 'Malhar', id: 'PLVLoWQFkZbhWQtJEMEHtW9NtpvK9Tyx8r' },
  { cls: 7, sub: 'Sanskrit', book: 'Deepakam', id: 'PLVLoWQFkZbhUvnyvtrj2jKvat-Zn_oGyu' },

  // CLASS 8 (2026-27 Part 1 & Part 2)
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 1)', id: 'PLVLoWQFkZbhVylYe3R4C-Rawvy9kqeAgr' },
  { cls: 8, sub: 'Mathematics', book: 'Ganita Prakash (Part 2)', id: 'PLVLoWQFkZbhV3m_i0GVJsXRUpO-LzqBDo' },
  { cls: 8, sub: 'Science', book: 'Curiosity', id: 'PLVLoWQFkZbhVe8qLXRTrE6P4lF52LSNzY' },
  { cls: 8, sub: 'Social Science', book: 'Exploring Society: India and Beyond (Part 1)', id: 'PLVLoWQFkZbhX1yVObiu0oBLu6u3Q7Ueo-' },
  { cls: 8, sub: 'English', book: 'Poorvi', id: 'PLVLoWQFkZbhWkWcYQLbRj2g21jEspRLA3' },
  { cls: 8, sub: 'Hindi', book: 'Malhar', id: 'PLVLoWQFkZbhVextVKYng4lFk7skWeYubC' },
  { cls: 8, sub: 'Sanskrit', book: 'Deepakam', id: 'PLVLoWQFkZbhWtH8WYzfktnsFe3Nw559gB' },

  // CLASS 9 (2026-27 NEW BOOKS)
  { cls: 9, sub: 'Mathematics', book: 'Ganita Manjari', id: 'PLVLoWQFkZbhVQXzaqvepVOIo6qaBktSts' },
  { cls: 9, sub: 'Science', book: 'Exploration', id: 'PLVLoWQFkZbhWYsg90ByY5256bcotkWMQi' },
  { cls: 9, sub: 'Social Science', book: 'Understanding Society: India and Beyond', id: 'PLEmUj_PmJ5oA' },
  { cls: 9, sub: 'English', book: 'Kaveri', id: 'PLVLoWQFkZbhWrMnZNTVc2a9x9lqxiW1QA' },
  { cls: 9, sub: 'Hindi', book: 'Ganga', id: 'PLVLoWQFkZbhWCEUBGqWpg5yO-KvIX6x0U' },
  { cls: 9, sub: 'Sanskrit', book: 'Sharada', id: 'PLdkIx9M4De3A' },

  // CLASS 10 (2026-27 CORE)
  { cls: 10, sub: 'Mathematics', book: 'NCERT Mathematics', id: 'PLVLoWQFkZbhWKEdwnxAMWbVWE16zqNWAv' },
  { cls: 10, sub: 'Science', book: 'NCERT Science', id: 'PLVLoWQFkZbhUsgGOhJ4d0x5Ya9dT_W-7A' },
  { cls: 10, sub: 'Science', book: 'NCERT Science (Physics)', id: 'PLVLoWQFkZbhXAipqg8dmzLQOED1uxgUTx' },
  { cls: 10, sub: 'Science', book: 'NCERT Science (Chemistry - Reactions)', id: 'PLVLoWQFkZbhV8gdBQOVjUpLW_3jwak-uA' },
  { cls: 10, sub: 'Science', book: 'NCERT Science (Chemistry - Acids)', id: 'PLVLoWQFkZbhWaXBY__hSb4UjRRlMNHQEg' },
  { cls: 10, sub: 'Science', book: 'NCERT Science (Biology)', id: 'PLVLoWQFkZbhXuBRmnH3CwHsk3ZzNHbXmG' },
  { cls: 10, sub: 'Social Science', book: 'Contemporary India II (Geography)', id: 'PLVLoWQFkZbhUF6s3tx21e_-Dhhn486_2l' },
  { cls: 10, sub: 'Social Science', book: 'Contemporary India II (Geo Part 2)', id: 'PLVLoWQFkZbhXzqLiby4Khwqyvf_yBb3bc' },
  { cls: 10, sub: 'Social Science', book: 'India & Contemporary World II (History)', id: 'PLVLoWQFkZbhXJMA8ncxvxljn3dcyVLc4H' },
  { cls: 10, sub: 'Social Science', book: 'Democratic Politics II (Civics)', id: 'PLVLoWQFkZbhVgB0R37yUZ9BqxFEl7tOK1' },
  { cls: 10, sub: 'Social Science', book: 'Understanding Economic Development', id: 'PLVLoWQFkZbhXvYWBQ_-7_K-GFCLX_P__A' },
  { cls: 10, sub: 'English', book: 'First Flight & Footprints without Feet', id: 'PLVLoWQFkZbhXv7Sj5rlnDgy2V-sV8E6Vc' },
  { cls: 10, sub: 'English', book: 'Footprints without Feet', id: 'PLVLoWQFkZbhUPs5wpjgLlq2fEhWWDGHi6' },
  { cls: 10, sub: 'Hindi', book: 'Kshitij Part 2 & Kritika Part 2', id: 'PLVLoWQFkZbhXrQ9yWGIsddggoR8utp4eC' },
  { cls: 10, sub: 'Hindi', book: 'Kshitij Part 2', id: 'PLVLoWQFkZbhW4sWRUHXJPSM8Nv14aA-O_' },
  { cls: 10, sub: 'Hindi', book: 'Kritika Part 2', id: 'PLVLoWQFkZbhWCYR_NgEsb0XBeepcTpbrd' },
  { cls: 10, sub: 'Hindi (Course B)', book: 'Sparsh & Sanchayan Part 2', id: 'PLVLoWQFkZbhUYLCZUIrHtbajXH6DLMrMa' },
  { cls: 10, sub: 'Hindi (Course B)', book: 'Sparsh Part 2', id: 'PLVLoWQFkZbhW0LTgQC8ls6RuLRvLEvvfG' },
  { cls: 10, sub: 'Sanskrit', book: 'Shemushi Part 2', id: 'PLVLoWQFkZbhV1jVvDT_7au0TX5l1jqBXo' },

  // CLASS 10 PYQs
  { cls: 10, sub: 'Mathematics', book: 'PYQ - Mathematics', id: 'PLVLoWQFkZbhX-hUoQTMerysCE2zG3MQl_', isPyq: true },
  { cls: 10, sub: 'Science', book: 'PYQ - Science', id: 'PLVLoWQFkZbhX8V19d_hXVBQsr0uhJmDtA', isPyq: true },
  { cls: 10, sub: 'English', book: 'PYQ - English', id: 'PLVLoWQFkZbhVfBeOltfiaJ1hn1GdlXiE9', isPyq: true },
  { cls: 10, sub: 'Hindi', book: 'PYQ - Hindi (Course A & B)', id: 'PLVLoWQFkZbhUvvMJd8GyeK19tdrEkXaS2', isPyq: true },
];

async function run() {
  const playlistsMeta = [];
  const allVideos = [];

  for (const pl of PLAYLISTS) {
    try {
      const r = await fetchPlaylistFull(pl);
      playlistsMeta.push({ cls: pl.cls, sub: pl.sub, book: pl.book, id: pl.id, isPyq: Boolean(pl.isPyq), plTitle: r.plTitle, count: r.count });
      console.log(`C${pl.cls} ${pl.sub} (${pl.book}) [${pl.id}] => ${r.count} vids`);
      allVideos.push(...r.videos);
      await new Promise(res => setTimeout(res, 120));
    } catch (e) {
      console.log(`ERR ${pl.id}:`, e.message);
    }
  }

  // Targeted channel searches for SST & Sanskrit PYQs + extra English PYQs not in the 10-item playlist
  const PYQ_DIRECT_QUERIES = [
    { sub: 'Social Science', q: 'Class 10 Social Science Previous Year Question Paper Solved Set 1' },
    { sub: 'Sanskrit', q: 'Class 10 Sanskrit Previous Year Question Paper 2021' },
    { sub: 'Sanskrit', q: 'Class 10 Sanskrit Previous Year Question Paper 2020' },
    { sub: 'English', q: 'Class 10 English CBSE Previous Year Questions Set 1 Solved' },
    { sub: 'Mathematics', q: 'Class 10 Maths Previous Year Questions Standard Basic Set 1 Solved' },
    { sub: 'Hindi', q: 'Class 10 Hindi Course A Previous Year Question Paper Solutions' },
    { sub: 'Hindi (Course B)', q: 'Class 10 Hindi Course B Previous Year Question Paper Solutions' },
  ];

  const pyqChannelHits = [];
  for (const pq of PYQ_DIRECT_QUERIES) {
    const hits = await searchChannelAST(pq.q);
    for (const h of hits) {
      // Strictly include only actual Solved Previous Year Question Paper videos for Class 10
      if (/class\s*10/i.test(h.title) && /previous\s*year|pyq/i.test(h.title) && !/ntse/i.test(h.title)) {
        pyqChannelHits.push({
          ...h,
          youtubeUrl: `https://www.youtube.com/watch?v=${h.youtubeVideoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${h.youtubeVideoId}/hqdefault.jpg`,
          cls: 10,
          sub: pq.sub,
          book: `PYQ - ${pq.sub}`,
          isPyq: true,
          sourceCourse: 'Class 10th Previous Year Question Paper Solutions',
        });
      }
    }
    await new Promise(res => setTimeout(res, 120));
  }

  console.log(`\nPYQ direct search extra hits: ${pyqChannelHits.length}`);
  fs.writeFileSync('scripts/mb_complete_2026_catalogue.json', JSON.stringify({ playlistsMeta, allVideos, pyqChannelHits }, null, 2));
  console.log(`Saved scripts/mb_complete_2026_catalogue.json (total playlist items: ${allVideos.length}, extra PYQ hits: ${pyqChannelHits.length})`);
}

run().catch(console.error);
