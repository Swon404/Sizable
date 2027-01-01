import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { jsonText, readCampaignFiles } from './campaign-files.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/game.mjs', ['game.mjs', 'text/javascript']],
  ['/hitboxes.mjs', ['hitboxes.mjs', 'text/javascript']],
  ['/public-levels.json', ['public-levels.json', 'application/json']],
  ['/runs.mjs', ['runs.mjs', 'text/javascript']],
  ['/replays.mjs', ['replays.mjs', 'text/javascript']],
  ['/editor.mjs', ['editor.mjs', 'text/javascript']],
  ['/campaign-data.mjs', ['campaign-data.mjs', 'text/javascript']],
  ['/campaign-editor.mjs', ['campaign-editor.mjs', 'text/javascript']],
  ['/level-data.mjs', ['level-data.mjs', 'text/javascript']],
  ['/physics.mjs', ['physics.mjs', 'text/javascript']],
  ['/rooms.mjs', ['rooms.mjs', 'text/javascript']],
  ['/sound.mjs', ['sound.mjs', 'text/javascript']],
  ['/audio/music.wav', ['audio/music.wav', 'audio/wav']],
  ...[2, 3, 4, 5].map(number => [`/audio/music-${number}.wav`, [`audio/music-${number}.wav`, 'audio/wav']]),
  ['/audio/cues.wav', ['audio/cues.wav', 'audio/wav']],
]);

const port = Number(process.env.SIZABLE_PORT || 5173);
const host = process.env.SIZABLE_HOST || '127.0.0.1';

createServer(async (request, response) => {
  const pathname = request.url?.split('?')[0];
  if (pathname === '/campaign.json') {
    try {
      const content = jsonText(await readCampaignFiles());
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch (error) {
      console.error(error.message);
      response.writeHead(500).end('Could not load campaign files.');
    }
    return;
  }
  const asset = assets.get(pathname);
  if (!asset) { response.writeHead(404).end(); return; }
  try {
    const [file, type] = asset;
    const content = await readFile(new URL(file, import.meta.url));
    const contentType = type === 'audio/wav' ? type : `${type}; charset=utf-8`;
    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': content.length });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, host, () => console.log(`Sizable is running at http://${host}:${port}`));
