import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { canonical, compareCampaign, publishedLevel, readCampaign } from './campaign-data.mjs';
import { jsonFile, jsonText, levelFile, orderFile, readCampaignFiles } from './campaign-files.mjs';

async function apply(files) {
  const staging = await mkdtemp(fileURLToPath(new URL('./levels/.campaign-', import.meta.url)));
  const writes = [];
  try {
    for (const [index, [destination, text]] of files.entries()) {
      const staged = join(staging, index + '.json');
      const original = await readFile(destination).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
      await writeFile(staged, text);
      writes.push({ destination, staged, original });
    }
    // Verify all files again before any replacement in case a level was edited while staging.
    for (const { destination, original } of writes) {
      const current = await readFile(destination).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
      if (current === null ? original !== null : !original || !current.equals(original)) {
        throw new Error('A campaign file changed during import. Run the import again.');
      }
    }
    const applied = [];
    try {
      for (const write of writes) {
        await rename(write.staged, write.destination);
        applied.push(write);
      }
    } catch (error) {
      for (const { destination, original } of applied.reverse()) {
        if (original === null) await rm(destination);
        else await writeFile(destination, original);
      }
      throw error;
    }
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

function checkPrevious(campaign, revision) {
  if (!/^[0-9a-f]{7,64}$/.test(revision)) throw new Error('Supply a Git commit hash to compare.');
  const fromGit = path => JSON.parse(execFileSync('git', ['show', revision + ':' + path], { encoding: 'utf8' }));
  const order = fromGit('levels/order.json');
  for (const [index, id] of order.entries()) {
    const current = campaign.levels[index];
    if (current?.id !== id) throw new Error('Existing campaign slots must stay in order.');
    const previous = fromGit('levels/' + id + '.json');
    const expected = publishedLevel(current.level, previous);
    if ((current.level.recordVersion ?? 1) < (expected.recordVersion ?? 1) ||
        (current.level.recordName ?? current.level.name) !== (previous.recordName ?? previous.name)) {
      throw new Error('Level ' + id + ' changed. Preserve its record name and update its record version with the campaign importer.');
    }
  }
}

try {
  const [command, file, option] = process.argv.slice(2);
  const current = await readCampaignFiles();
  if (command === 'check') {
    if (file) checkPrevious(current, file);
    console.log('Validated ' + current.levels.length + ' built-in levels.');
  } else if (command === 'build' && file) {
    await writeFile(file, jsonText(current));
  } else if (command === 'import' && file && (!option || option === '--write')) {
    const candidate = readCampaign(await jsonFile(file));
    const { changed, conflicts } = compareCampaign(current, candidate);
    if (conflicts.length) throw new Error('These slots changed since export: ' + conflicts.join(', ') + '. Export a fresh campaign and resolve those edits first.');
    const updates = changed.map(({ id, level, previous }) => ({ id, level: publishedLevel(level, previous) }));
    console.log(updates.length ? updates.map(({ id, level }) => id + '  ' + level.name).join('\n') : 'No campaign changes.');
    if (updates.length && option === '--write') {
      const order = candidate.levels.map(entry => entry.id);
      const writes = updates.map(entry => [levelFile(entry.id), jsonText(entry.level)]);
      if (canonical(order) !== canonical(current.levels.map(entry => entry.id))) writes.push([orderFile, jsonText(order)]);
      await apply(writes);
      console.log('Updated ' + updates.length + ' level files. Review the Git diff before publishing.');
    } else if (updates.length) console.log('Preview only. Repeat with --write to apply these files.');
  } else {
    throw new Error('Usage: node campaign-tool.mjs check [commit] | build <file> | import <file> [--write]');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
