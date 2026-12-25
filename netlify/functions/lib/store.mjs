// Netlify Blobs: built-in storage on Netlify, no extra account needed.
import { getStore } from '@netlify/blobs';

export const orders = () => getStore({ name: 'orders', consistency: 'strong' });
export const photos = () => getStore({ name: 'photos', consistency: 'strong' });
// Small lookups: draft/<draft id> -> order id, pi/<payment intent> -> order id
export const reviews = () => getStore({ name: 'reviews', consistency: 'strong' });
export const index = () => getStore({ name: 'index', consistency: 'strong' });

export async function getOrder(id) {
  return orders().get(id, { type: 'json' });
}

export async function saveOrder(order) {
  order.updatedAt = new Date().toISOString();
  await orders().setJSON(order.id, order);
  return order;
}

export async function listOrders() {
  const { blobs } = await orders().list();
  const all = await Promise.all(blobs.map(b => orders().get(b.key, { type: 'json' })));
  return all.filter(Boolean).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

// Every photo key a stored order points at.
export function photoKeys(order) {
  const keys = [];
  for (const p of order.players || []) if (p.photo && p.photo.key) keys.push(p.photo.key);
  if (order.coach && order.coach.photo && order.coach.photo.key) keys.push(order.coach.photo.key);
  if (order.teamPhoto && order.teamPhoto.key) keys.push(order.teamPhoto.key);
  for (const ph of order.photos || []) if (ph && ph.key) keys.push(ph.key); // My Rookie Pack photos
  return keys;
}

// Every review, newest first (pending, published and hidden).
export async function listReviews() {
  const store = reviews();
  const { blobs } = await store.list({ prefix: 'r/' });
  const all = await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })));
  return all.filter(Boolean).sort((a, b) => (b.at || '').localeCompare(a.at || ''));
}
