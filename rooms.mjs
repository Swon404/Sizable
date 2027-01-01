import { readCampaign } from './campaign-data.mjs';

export const cell = 18;
export const normalSize = 2 * cell;
export const roomWidth = 54 * cell;
export const roomHeight = 25 * cell;

async function loadCampaign() {
  if (import.meta.url.startsWith('file:')) {
    const { readCampaignFiles } = await import('./campaign-files.mjs');
    return readCampaignFiles();
  }
  const response = await fetch(new URL('./campaign.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load the Sizable campaign.');
  return readCampaign(await response.json());
}

export const campaign = await loadCampaign();
export const rooms = campaign.levels.map(entry => entry.level);
