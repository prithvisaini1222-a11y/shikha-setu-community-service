async function check() {
  // 1. Check custom.js publicly
  const jsRes = await fetch('https://www.magnetbrains.com/wp-content/themes/magnetbrains_2.0_theme/assets/js/custom.js?ver=6.9.4');
  const js = await jsRes.text();
  console.log('custom.js len:', js.length);
  console.log(js.slice(0, 2500));

  // 2. Check @MagnetBrainsEducation public YouTube playlists search for updated courses + PYQs
  const queries = [
    'Ganita Prakash Part 2 Class 8',
    'Ganita Manjari Class 9',
    'Exploration Class 9 Science',
    'Kaveri Class 9 English',
    'Ganga Class 9 Hindi',
    'Understanding Society Class 9',
    'Sharada Class 9 Sanskrit',
    'Previous Year Questions Class 10',
  ];
  for (const q of queries) {
    const url = `https://www.youtube.com/@MagnetBrainsEducation/search?query=${encodeURIComponent(q)}`;
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      }
    });
    const html = await r.text();
    const plMatches = [...html.matchAll(/"playlistId":"(PL[a-zA-Z0-9_-]+)".*?"title":\{"runs":\[\{"text":"([^"]+)"\}/g)];
    const unique = new Map();
    for (const m of plMatches) unique.set(m[1], m[2]);
    // Also broader match
    const plIds = [...new Set([...html.matchAll(/playlist\?list=(PL[a-zA-Z0-9_-]+)/g)].map(m => m[1]))];
    console.log(`\nYT Search "${q}" => playlists named:`, [...unique.entries()].slice(0, 6), 'rawPlIds:', plIds.slice(0, 6));
  }
}
check().catch(console.error);
