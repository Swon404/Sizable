import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { campaign } from '../rooms.mjs';
import { campaignDraft, compileCampaignDraft } from '../campaign-editor.mjs';
import { campaignFingerprint, compareCampaign, publishedLevel } from '../campaign-data.mjs';

test('every built-in room survives a campaign editor round trip', () => {
  for (const entry of campaign.levels) {
    assert.deepEqual(compileCampaignDraft(campaignDraft(entry).level), entry.level, entry.id);
  }
});

test('layout changes start new records and renames retain the original record identity', () => {
  const previous = campaign.levels[78].level;
  const draft = campaignDraft(campaign.levels[78]);
  draft.level.name = 'Star Slide revised';
  const renamed = publishedLevel(compileCampaignDraft(draft.level), previous);
  assert.equal(renamed.recordName, previous.name);
  assert.equal(renamed.recordVersion, previous.recordVersion);
  draft.level.rooms[0].objects.find(item => item.type === 'shootingStar').seekSpeed = 95;
  const edited = publishedLevel(compileCampaignDraft(draft.level), previous);
  assert.equal(edited.recordVersion, previous.recordVersion + 1);
  assert.equal(edited.recordName, previous.name);
});

test('campaign diffs skip unchanged slots from older exports and flag conflicting edits', () => {
  const baseline = structuredClone(campaign);
  const backup = structuredClone(campaign);
  backup.levels.forEach(entry => { entry.base = campaignFingerprint(entry.level); });
  baseline.levels[78].level.name = 'New Star Slide';
  backup.levels[104].level.sections[1].name = 'Practice Breach';
  const diff = compareCampaign(baseline, backup);
  assert.deepEqual(diff.changed.map(entry => entry.id), ['105']);
  assert.deepEqual(diff.conflicts, []);
  backup.levels[78].level.name = 'Different Star Slide';
  assert.deepEqual(compareCampaign(baseline, backup).conflicts, ['079']);
});

test('repo importer previews all changes and only writes the edited slots', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sizable-campaign-'));
  try {
    await cp(new URL('../levels', import.meta.url), join(dir, 'levels'), { recursive: true });
    for (const name of ['campaign-data.mjs', 'campaign-files.mjs', 'campaign-tool.mjs']) {
      await cp(new URL('../' + name, import.meta.url), join(dir, name));
    }
    const backup = structuredClone(campaign);
    backup.levels.forEach(entry => { entry.base = campaignFingerprint(entry.level); });
    backup.levels[78].level.shootingStars[0].seekSpeed = 95;
    backup.levels[104].level.sections[1].name = 'Practice Breach';
    const input = join(dir, 'backup.json');
    await writeFile(input, JSON.stringify(backup));
    const tool = (...args) => execFileSync(process.execPath, [join(dir, 'campaign-tool.mjs'), ...args],
      { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    assert.match(tool('import', input), /Preview only/);
    const collected = join(dir, 'built.json');
    tool('build', collected);
    const { readFile } = await import('node:fs/promises');
    assert.deepEqual(JSON.parse(await readFile(collected, 'utf8')), campaign);
    assert.match(tool('import', input, '--write'), /Updated 2 level files/);
    tool('build', collected);
    const result = JSON.parse(await readFile(collected, 'utf8'));
    const changed = result.levels.filter((entry, index) => JSON.stringify(entry) !== JSON.stringify(campaign.levels[index]));
    assert.deepEqual(changed.map(entry => entry.id), ['079', '105']);
    assert.equal(changed[0].level.shootingStars[0].seekSpeed, 95);
    assert.equal(changed[0].level.recordVersion, campaign.levels[78].level.recordVersion + 1);
    assert.equal(changed[1].level.sections[1].name, 'Practice Breach');
    assert.equal(changed[1].level.recordVersion, campaign.levels[104].level.recordVersion);
    assert.match(tool('import', input), /No campaign changes/);
    backup.levels[78].level.shootingStars[0].seekSpeed = 90;
    await writeFile(input, JSON.stringify(backup));
    assert.throws(() => tool('import', input, '--write'), /079/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
