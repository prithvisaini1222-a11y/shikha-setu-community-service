async function inspectOne() {
  const html = await (await fetch('https://www.youtube.com/playlist?list=PLVLoWQFkZbhWYsg90ByY5256bcotkWMQi', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36' }
  })).text();
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  const ytData = JSON.parse(m[1]);
  const apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
  const clientVersion = html.match(/"clientVersion":"([^"]+)"/)?.[1] || '2.20260101.00.00';

  const lockups = [];
  const continuations = [];
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (node.lockupViewModel && node.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
      lockups.push(node.lockupViewModel);
    } else if (node.continuationCommand?.token) {
      continuations.push(node.continuationCommand.token);
    }
    if (Array.isArray(node)) node.forEach(walk);
    else Object.values(node).forEach(walk);
  }
  walk(ytData);
  console.log('Lockups found on page 1:', lockups.length, 'Continuations:', continuations.length);
  if (lockups[0]) {
    console.log('Sample lockupViewModel:', JSON.stringify(lockups[0]).slice(0, 1200));
  }
  if (continuations[0] && apiKey) {
    const bRes = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 Chrome/126.0.0.0' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion } }, continuation: continuations[0] })
    });
    const bJson = await bRes.json();
    const lockups2 = [];
    function walk2(node) {
      if (!node || typeof node !== 'object') return;
      if (node.lockupViewModel && node.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') lockups2.push(node.lockupViewModel);
      if (node.playlistVideoRenderer) lockups2.push(node.playlistVideoRenderer);
      if (Array.isArray(node)) node.forEach(walk2);
      else Object.values(node).forEach(walk2);
    }
    walk2(bJson);
    console.log('Page 2 lockups/renderers found:', lockups2.length, 'Sample[0] keys:', lockups2[0] ? Object.keys(lockups2[0]) : []);
  }
}
inspectOne();
