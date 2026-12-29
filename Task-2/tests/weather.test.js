const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getWeather } = require('../app');

function response(data, status = 200) {
  return { ok: status >= 200 && status < 300, status,
    json: async () => data };
}
function fixture(url) {
  if (url.includes('api.worldbank.org')) {
    return response([{}, [{
      name: 'Egypt, Arab Rep.', capitalCity: 'Cairo',
      latitude: '30.04', longitude: '31.24', region: { id: 'MEA' }
    }]]);
  }
  assert.match(url, /latitude=30\.04&longitude=31\.24/);
  return response({ current: { temperature_2m: 22.5 } });
}

test('success: country + location + temperature + coordinates', async () => {
  assert.deepEqual(await getWeather(' Egypt ', fixture), {
    country: 'Egypt, Arab Rep.', location: 'Cairo', latitude: 30.04,
    longitude: 31.24, temperature: 22.5
  });
});
test('empty input', async () => {
  await assert.rejects(() => getWeather('  ', fixture), /enter a country/);
});
test('country not found', async () => {
  await assert.rejects(() => getWeather('Unknown', () => response({}, 404)),
    /Country not found/);
});
test('empty country results', async () => {
  await assert.rejects(() => getWeather('Unknown', () => response([{}, []])),
    /Country not found/);
});
test('invalid token/access denied', async () => {
  await assert.rejects(() => getWeather('Egypt', url =>
    url.includes('api.worldbank.org') ? fixture(url) : response({}, 401)),
    /invalid API token/);
});
test('weather server unavailable', async () => {
  await assert.rejects(() => getWeather('Egypt', url =>
    url.includes('api.worldbank.org') ? fixture(url) : response({}, 503)),
    /HTTP 503/);
});
test('network failure', async () => {
  await assert.rejects(() => getWeather('Egypt', () => {
    throw new Error('connection failed');
  }), /network error/);
});
test('invalid JSON', async () => {
  await assert.rejects(() => getWeather('Egypt', () => ({
    ok: true, status: 200, json: async () => { throw new Error('invalid JSON'); }
  })), /invalid JSON/);
});
test('missing weather data', async () => {
  await assert.rejects(() => getWeather('Egypt', url =>
    url.includes('api.worldbank.org') ? fixture(url) : response({})),
    /temperature is unavailable/);
});
