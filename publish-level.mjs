import { readFileSync, writeFileSync } from 'node:fs';
import { compileLevel, readLevel, readPublishedLevels } from './level-data.mjs';

const catalogue = new URL('./public-levels.json', import.meta.url);
const [file, id, revisionText, author] = process.argv.slice(2);

try {
  const existing = readPublishedLevels(JSON.parse(readFileSync(catalogue, 'utf8')));
  if (file === '--check') {
    if (id) {
      const previous = readPublishedLevels(JSON.parse(readFileSync(id, 'utf8')));
      for (const entry of previous) {
        const current = existing.find(candidate => candidate.id === entry.id && candidate.revision === entry.revision);
        if (JSON.stringify(current) !== JSON.stringify(entry)) {
          throw new Error('Published release ' + entry.id + ' r' + entry.revision + ' changed. Add a new revision instead.');
        }
      }
    }
  } else {
    const revision = Number(revisionText);
    if (!file || !id || !Number.isSafeInteger(revision) || revision < 1 || !author) {
      throw new Error('Usage: node publish-level.mjs exported.sizable.json level-id revision "Author name"');
    }
    if (existing.some(entry => entry.id === id && entry.revision >= revision)) {
      throw new Error('Use a higher revision number. Published revisions are permanent.');
    }
    const level = readLevel(JSON.parse(readFileSync(file, 'utf8')));
    compileLevel(level);
    const updated = readPublishedLevels([...existing, { id, revision, author, level }]);
    writeFileSync(catalogue, JSON.stringify(updated, null, 2) + '\n');
    console.log('Added ' + level.name + ' revision ' + revision + '. Commit public-levels.json to publish it.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
