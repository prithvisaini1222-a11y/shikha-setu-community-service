import fs from 'node:fs';

function walk(node, fn) {
  if (!node || typeof node !== 'object') return;
  fn(node);
  if (Array.isArray(node)) node.forEach(x => walk(x, fn));
  else Object.values(node).forEach(x => walk(x, fn));
}

function extractLockup(lvm) {
  const id = lvm.contentId;
  const title = lvm.metadata?.lockupMetadataViewModel?.title?.content || '';
  let duration = '15m';
  walk(lvm.contentImage, (o) => {
    if (o.thumbnailBadgeViewModel?.text && /\d+:\d+/.test(o.thumbnailBadgeViewModel.text)) {
      duration = o.thumbnailBadgeViewModel.text.trim();
    }
  });
  return { id, title, duration };
}

async function searchPlaylistsAST(q) {
  const url = `https://www.youtube.com/@MagnetBrainsEducation/search?query=${encodeURIComponent(q)}`;
  const html = await (await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' }
  })).text();
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) return { playlists: [], videos: [] };
  const ytData = JSON.parse(m[1]);
  const playlists = [];
  const videos = [];
  const seenPl = new Set();
  const seenVid = new Set();
  walk(ytData, (o) => {
    if (o.lockupViewModel && o.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST') {
      const pid = o.lockupViewModel.contentId;
      const title = o.lockupViewModel.metadata?.lockupMetadataViewModel?.title?.content || '';
      if (pid && !seenPl.has(pid)) {
        seenPl.add(pid);
        playlists.push({ id: pid, title });
      }
    } else if (o.playlistRenderer && o.playlistRenderer.playlistId) {
      const pid = o.playlistRenderer.playlistId;
      const title = o.playlistRenderer.title?.simpleText || '';
      if (!seenPl.has(pid)) {
        seenPl.add(pid);
        playlists.push({ id: pid, title });
      }
    } else if (o.videoRenderer && o.videoRenderer.videoId) {
      const r = o.videoRenderer;
      if (!seenVid.has(r.videoId)) {
        seenVid.add(r.videoId);
        videos.push({
          id: r.videoId,
          title: r.title?.runs?.map(x => x.text).join('') || '',
          duration: r.lengthText?.simpleText || '15m',
        });
      }
    }
  });
  return { playlists, videos };
}

async function run() {
  const queries = [
    'Class 6 Maths Ganita Prakash',
    'Class 6 Science Curiosity',
    'Class 6 Social Science Exploring Society',
    'Class 6 English Poorvi',
    'Class 6 Hindi Malhar',
    'Class 6 Sanskrit Deepakam',
    'Class 9 Ganita Manjari Part 2',
    'Class 9 Understanding Society Part 2',
    'Class 10 Economics Understanding Economic Development',
    'Class 10 Hindi Kritika Part 2',
    'Class 10 Social Science Previous Year Question Paper 2023 Set 1',
    'Class 10 Sanskrit Previous Year Question Paper 2021',
  ];

  const out = {};
  for (const q of queries) {
    const r = await searchPlaylistsAST(q);
    out[q] = r;
    console.log(`\nQ: "${q}"`);
    r.playlists.slice(0, 4).forEach(p => console.log(`  PL: ${p.id} | ${p.title}`));
    r.videos.slice(0, 3).forEach(v => console.log(`  VID: ${v.id} [${v.duration}] | ${v.title}`));
    await new Promise(res => setTimeout(res, 150));
  }
  fs.writeFileSync('scripts/c6_c10_ast_search.json', JSON.stringify(out, null, 2));
}

run().catch(console.error);
