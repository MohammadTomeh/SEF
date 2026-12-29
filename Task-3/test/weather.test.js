const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../app');

const germanCountry = {
  name: 'Germany', country: 'Germany', feature_code: 'PCLI',
  latitude: 51.5, longitude: 10.5
};
const syrianCountry = {
  name: 'Syria', country: 'Syria', feature_code: 'PCLI',
  latitude: 35, longitude: 38
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

// Inject provider responses but exercise real Express routes over HTTP.
async function run(fetchImpl, route) {
  const server = createApp(fetchImpl).listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const response = await fetch('http://127.0.0.1:' +
                                 server.address().port + route);
    const body = route.startsWith('/api/') ? await response.json()
                                          : await response.text();
    return { status: response.status, body };
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('serves the browser application', async () => {
  const result = await run(() => { throw new Error('unexpected API call'); }, '/');
  assert.equal(result.status, 200);
  assert.match(result.body, /Weather App/);
  assert.match(result.body, /Get Weather/);
});

test('Germany returns country, coordinates and Celsius', async () => {
  const called = [];
  const result = await run(async url => {
    called.push(url);
    return called.length === 1
      ? json({ results: [{ name: 'Germany', feature_code: 'PPL',
                           latitude: 1, longitude: 1 }, germanCountry] })
      : json({ current: { temperature_2m: 4.8 } });
  }, '/api/weather?country=%20germany%20');
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    country: 'Germany', latitude: 51.5, longitude: 10.5, temperature: 4.8
  });
  assert.equal(called[0].searchParams.get('name'), 'germany');
  assert.equal(called[1].searchParams.get('latitude'), '51.5');
  assert.equal(called[1].searchParams.get('longitude'), '10.5');
  assert.equal(called[1].searchParams.get('current'), 'temperature_2m');
  assert.equal(called[1].searchParams.get('temperature_unit'), 'celsius');
});

test('Syria and zero-degree data are valid', async () => {
  let count = 0;
  const result = await run(async () => ++count === 1
    ? json({ results: [syrianCountry] })
    : json({ current: { temperature_2m: 0 } }),
  '/api/weather?country=Syria');
  assert.equal(result.status, 200);
  assert.equal(result.body.country, 'Syria');
  assert.equal(result.body.temperature, 0);
});

test('missing, blank or duplicate country returns 400', async () => {
  const shouldNotFetch = () => { throw new Error('unexpected API call'); };
  for (const route of ['/api/weather', '/api/weather?country=%20',
    '/api/weather?country=Syria&country=Germany']) {
    const result = await run(shouldNotFetch, route);
    assert.equal(result.status, 400);
  }
});

test('unknown query and city with same name are not countries', async () => {
  for (const body of [{}, { results: [{ name: 'Example', feature_code: 'PPL' }] }]) {
    const result = await run(async () => json(body), '/api/weather?country=Example');
    assert.equal(result.status, 404);
  }
});

test('ambiguous partial matches ask for full country name', async () => {
  const result = await run(async () => json({ results: [
    { name: 'Congoland A', feature_code: 'PCLI' },
    { name: 'Congoland B', feature_code: 'PCLI' }
  ] }), '/api/weather?country=Congo');
  assert.equal(result.status, 400);
  assert.match(result.body.error, /full name/);
});

test('upstream credential failure is readable', async () => {
  const result = await run(async () => json({}, 401),
                           '/api/weather?country=Syria');
  assert.equal(result.status, 502);
  assert.match(result.body.error, /credentials/);
});

test('upstream outage and missing temperature return 502', async () => {
  const outage = await run(async () => json({}, 503),
                           '/api/weather?country=Syria');
  assert.equal(outage.status, 502);
  let count = 0;
  const missing = await run(async () => ++count === 1
    ? json({ results: [syrianCountry] })
    : json({ current: {} }), '/api/weather?country=Syria');
  assert.equal(missing.status, 502);
});

test('timeout and network failure produce useful errors', async () => {
  const timeout = await run(async () => {
    const error = new Error('timeout');
    error.name = 'TimeoutError';
    throw error;
  }, '/api/weather?country=Syria');
  assert.equal(timeout.status, 504);
  const offline = await run(async () => { throw new TypeError('offline'); },
                            '/api/weather?country=Syria');
  assert.equal(offline.status, 503);
  assert.match(offline.body.error, /Network error/);
});

test('browser assets are available', async () => {
  const result = await run(() => { throw new Error('unexpected API call'); }, '/script.js');
  assert.equal(result.status, 200);
  assert.match(result.body, /Get Weather/);
  const style = await run(() => { throw new Error('unexpected API call'); }, '/style.css');
  assert.equal(style.status, 200);
  assert.match(style.body, /weather-card/);
});
