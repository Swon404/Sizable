import { readFile } from 'node:fs/promises';
import { campaignId, makeCampaign, readCampaign } from './campaign-data.mjs';

const directory = new URL('./levels/', import.meta.url);
export const levelFile = id => new URL(id + '.json', directory);
export const orderFile = new URL('order.json', directory);
export const jsonFile = async url => JSON.parse(await readFile(url, 'utf8'));
export const jsonText = value => JSON.stringify(value, null, 2) + '\n';

export async function readCampaignFiles() {
  const order = await jsonFile(orderFile);
  if (!Array.isArray(order) || !order.length || order.length > 9999 || order.some((id, index) => id !== campaignId(index))) {
    throw new Error('Invalid levels/order.json. List the stable slot IDs in order.');
  }
  const levels = await Promise.all(order.map(async id => ({ id, level: await jsonFile(levelFile(id)) })));
  return readCampaign(makeCampaign(levels));
}
