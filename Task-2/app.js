const readline = require('node:readline');

// GET JSON with an understandable error instead of a crash.
async function getJSON(url, apiName, fetchData = fetch) {
  let response;
  try {
    response = await fetchData(url, { signal: AbortSignal.timeout(10000) });
  } catch {
    throw new Error(apiName + ': network error or request timed out.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error(apiName + ': invalid API token or access denied.');
  }
  if (response.status === 404 && apiName === 'Country API') {
    throw new Error('Country not found. Check the country name.');
  }
  if (!response.ok) {
    throw new Error(apiName + ': request failed (HTTP ' + response.status + ').');
  }

  try {
    return await response.json();
  } catch {
    throw new Error(apiName + ': invalid JSON response.');
  }
}

// First get a country's coordinates, then fetch its current weather.
async function getWeather(countryName, fetchData = fetch) {
  const name = countryName.trim();
  if (!name) throw new Error('Please enter a country name.');

  const countryURL = 'https://api.worldbank.org/v2/country?format=json&per_page=400';
  const data = await getJSON(countryURL, 'Country API', fetchData);
  const countries = data[1];
  if (!Array.isArray(countries)) {
    throw new Error('Country API: unexpected response.');
  }
  // A few familiar names differ from the World Bank's official names.
  const aliases = {
    egypt: 'egypt, arab rep.', palestine: 'west bank and gaza',
    usa: 'united states', uk: 'united kingdom',
    'south korea': 'korea, rep.', iran: 'iran, islamic rep.'
  };
  const search = aliases[name.toLowerCase()] || name.toLowerCase();
  const country = countries.find(item =>
    item.region?.id !== 'NA' &&
    [item.name, item.id, item.iso2Code].some(
      value => value && value.toLowerCase() === search)
  );
  if (!country) throw new Error('Country not found. Check the country name.');

  const latitude = Number(country.latitude);
  const longitude = Number(country.longitude);
  if (!country.latitude || !country.longitude ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Country API: coordinates are unavailable.');
  }
  const weatherURL = 'https://api.open-meteo.com/v1/forecast' +
    '?latitude=' + latitude + '&longitude=' + longitude +
    '&current=temperature_2m&temperature_unit=celsius';

  const weather = await getJSON(weatherURL, 'Weather API', fetchData);
  const temperature = weather.current?.temperature_2m;
  if (!Number.isFinite(temperature)) {
    throw new Error('Weather API: temperature is unavailable.');
  }

  return {
    country: country.name,
    location: country.capitalCity || 'Country coordinates',
    latitude,
    longitude,
    temperature
  };
}

// Prompt the user through the terminal.
function main(fetchData = fetch) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  rl.question('Enter a country name: ', async (countryName) => {
    try {
      const data = await getWeather(countryName, fetchData);
      console.log('\n--- Current Weather ---');
      console.log('Country: ' + data.country);
      console.log('Location: ' + data.location);
      console.log('Temperature: ' + data.temperature + ' °C');
      console.log('Longitude: ' + data.longitude);
      console.log('Latitude: ' + data.latitude);
    } catch (error) {
      console.error('Error: ' + error.message);
      process.exitCode = 1;
    } finally {
      rl.close();
    }
  });
}

if (require.main === module) main();
module.exports = { getWeather, main };
