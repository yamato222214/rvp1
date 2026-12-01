import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';

// Запускать только на отдельной чистой тестовой базе: сценарий покупает демонстрационный лот.
const base = process.env.GAMEDEAL_TEST_URL;
const password = 'Test-Only_2026';

async function request(path, { status = 200, method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(new URL(`/api${path}`, base), {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  });
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result));
  return result;
}

test('PostgreSQL API: каталог, регистрация, права, резерв и подтверждение', { skip: !base }, async () => {
  assert.equal((await request('/health')).database, 'PostgreSQL');
  assert.equal((await request('/games')).total, 6);
  const catalog = await request('/offers?game=dota2&category=skins&search=ARCANA&sort=price-asc');
  assert.equal(catalog.total, 1, 'Нужна свежая тестовая база с исходными данными');
  const offer = catalog.data[0];
  assert.equal(offer.priceRub, 2500);

  const stamp = randomBytes(4).toString('hex');
  async function register(prefix, role) {
    const username = prefix + stamp;
    const email = username + '@example.test';
    const result = await request('/auth/register', {
      status: 201, method: 'POST', body: { username, email, password, acceptRules: 'on', role }
    });
    assert.equal(result.user.balance, 5000);
    return { ...result, email };
  }

  const buyer = await register('buyer');
  const other = await register('other');
  await request('/auth/login', {
    status: 401, method: 'POST', body: { email: buyer.email, password: 'wrong-password' }
  });
  const login = await request('/auth/login', {
    method: 'POST', body: { email: buyer.email, password }
  });
  assert.equal(login.user.id, buyer.user.id);

  await request('/offers', {
    status: 403, method: 'POST', token: buyer.token,
    body: { game: 'dota2', category: 'skins', title: 'Тестовый лот', priceRub: 4 }
  });
  await request('/deals', {
    status: 400, method: 'POST', token: buyer.token,
    body: { offerId: 3, deliveryContact: 'test-contact' }
  });
  assert.equal((await request('/auth/me', { token: buyer.token })).user.balance, 5000);

  const payload = { offerId: offer.id, deliveryContact: 'test-contact' };
  const initial = await request('/deals', { status: 201, method: 'POST', body: payload, token: buyer.token });
  assert.equal(initial.remainingBalance, 2500);
  assert.equal(initial.deal.status, 'escrow_locked');
  assert.equal((await request(`/offers/${offer.id}`)).data.status, 'reserved');
  await request('/deals', { status: 400, method: 'POST', body: payload, token: other.token });
  assert.equal((await request('/deals', { token: other.token })).total, 0);
  assert.equal((await request('/deals', { token: buyer.token })).total, 1);

  const confirm = `/deals/${initial.deal.id}/confirm`;
  await request(confirm, { status: 404, method: 'PATCH', token: other.token });
  const completed = await request(confirm, { method: 'PATCH', token: buyer.token });
  assert.equal(completed.deal.status, 'completed');
  assert.equal(completed.deal.commission, 125);
  assert.equal(completed.deal.sellerPayout, 2375);
  await request(confirm, { status: 400, method: 'PATCH', token: buyer.token });
  assert.equal((await request(`/offers/${offer.id}`)).data.status, 'sold');

  await request('/auth/register', {
    status: 400, method: 'POST',
    body: { username: 'admin' + stamp, email: 'admin' + stamp + '@example.test', password, acceptRules: 'on', role: 'admin' }
  });
  const seller = await register('seller', 'seller');
  assert.equal(seller.user.role, 'seller');
  const listing = await request('/offers', {
    status: 201, method: 'POST', token: seller.token,
    body: { game: 'rust', category: 'gold', title: 'Тестовый лот ' + stamp, priceRub: '100.00' }
  });
  assert.equal(listing.data.sellerId, seller.user.id);
  const found = await request('/offers?game=rust&search=' + stamp);
  assert.equal(found.data[0].id, listing.data.id);
  const order = { offerId: listing.data.id, deliveryContact: 'test-contact' };
  await request('/deals', { status: 400, method: 'POST', token: seller.token, body: order });
  const purchased = await request('/deals', { status: 201, method: 'POST', token: other.token, body: order });
  assert.equal(purchased.deal.sellerId, seller.user.id);
  await request(`/deals/${purchased.deal.id}/confirm`, { method: 'PATCH', token: other.token });
  assert.equal((await request('/auth/me', { token: seller.token })).user.balance, 5095);
});
