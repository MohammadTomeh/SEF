const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../public/script.js'), 'utf8');

function loadUi(fetchImpl) {
  const button = { disabled: false };
  const spinner = { hidden: true };
  button.querySelector = () => spinner;
  const elements = {
    'country-input': { value: 'Syria' },
    'submit-button': button,
    'button-label': {},
    'status': {},
    'error': { hidden: true },
    'results': { hidden: true },
    'country': {},
    'latitude': {},
    'longitude': {},
    'temperature': {}
  };
  let submit;
  const form = {
    addEventListener: (_, fn) => { submit = fn; },
    setAttribute: () => {}
  };
  elements['weather-form'] = form;
  vm.runInNewContext(source, {
    document: { getElementById: id => elements[id] },
    fetch: fetchImpl
  });
  return { elements, spinner, submit: () => submit({ preventDefault() {} }) };
}

test('frontend displays spinner then correct values and unlocks input', async () => {
  let resolveRequest;
  const wait = new Promise(resolve => { resolveRequest = resolve; });
  const ui = loadUi(url => {
    assert.equal(url, '/api/weather?country=Syria');
    return wait;
  });
  const work = ui.submit();
  assert.equal(ui.spinner.hidden, false);
  assert.equal(ui.elements['submit-button'].disabled, true);
  resolveRequest({ ok: true, json: async () => ({
    country: 'Syria', latitude: 35, longitude: 38, temperature: 9.9
  }) });
  await work;
  assert.equal(ui.spinner.hidden, true);
  assert.equal(ui.elements['submit-button'].disabled, false);
  assert.equal(ui.elements.results.hidden, false);
  assert.equal(ui.elements.country.textContent, 'Syria');
  assert.equal(ui.elements.latitude.textContent, '35.0000');
  assert.equal(ui.elements.longitude.textContent, '38.0000');
  assert.equal(ui.elements.temperature.textContent, '9.9°C');
});

test('frontend displays a server error and clears the previous result', async () => {
  const ui = loadUi(async () => ({
    ok: false, json: async () => ({ error: 'Country not found.' })
  }));
  ui.elements.results.hidden = false;
  await ui.submit();
  assert.equal(ui.elements.error.hidden, false);
  assert.equal(ui.elements.error.textContent, 'Country not found.');
  assert.equal(ui.elements.results.hidden, true);
  assert.equal(ui.elements['submit-button'].disabled, false);
});
