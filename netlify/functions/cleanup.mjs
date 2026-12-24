// Runs once a day by itself. Keeps kids' photos only as long as needed (see privacy.html):
//  - photos uploaded but never turned into an order: deleted after 3 days
//  - unpaid orders (awaiting payment / expired / cancelled): deleted with photos after 30 days
//  - shipped or delivered orders: photos deleted 60 days after shipping (order record kept)
import { orders, photos, index, listOrders, saveOrder, photoKeys } from './lib/store.mjs';
import { clearOldLimits } from './lib/limit.mjs';

const DAY = 864e5;

export default async () => {
  const now = Date.now();
  const all = await listOrders();
  const drafts = new Set(all.map(o => o.draft));
  let removedPhotos = 0, removedOrders = 0;

  for (const o of all) {
    const age = now - Date.parse(o.createdAt);
    if (['awaiting_payment', 'payment_expired', 'cancelled'].includes(o.status) && age > 30 * DAY) {
      await Promise.all(photoKeys(o).map(k => photos().delete(k)));
      await orders().delete(o.id);
      if (o.draft) await index().delete('draft/' + o.draft);
      removedOrders++;
      continue;
    }
    if (['shipped', 'delivered'].includes(o.status) && o.shippedAt && now - Date.parse(o.shippedAt) > 60 * DAY && !o.photosDeleted) {
      const keys = photoKeys(o);
      await Promise.all(keys.map(k => photos().delete(k)));
      o.photosDeleted = new Date().toISOString();
      await saveOrder(o);
      removedPhotos += keys.length;
    }
  }

  const { blobs } = await photos().list();
  for (const b of blobs) {
    const draft = b.key.split('/')[0];
    if (drafts.has(draft)) continue;
    const meta = await photos().getMetadata(b.key);
    const at = meta && meta.metadata && Date.parse(meta.metadata.uploadedAt);
    if (!at || now - at > 3 * DAY) { await photos().delete(b.key); removedPhotos++; }
  }
  const removedLimits = await clearOldLimits();
  console.log(`cleanup: ${removedOrders} orders, ${removedPhotos} photos, ${removedLimits} old rate-limit counters removed`);
};

export const config = { schedule: '@daily' };
