const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Handle provider outages, invalid responses, credentials, and timeouts.
async function requestJson(url, fetchImpl, service) {
  let response;
  try {
    response = await fetchImpl(url, {
      signal: AbortSignal.timeout(12000)
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new AppError(504, service + ' timed out. Please try again.');
    }
    throw new AppError(503, 'Network error. Could not reach ' + service + '.');
  }
  if (response.status === 401 || response.status === 403) {
    throw new AppError(502, service + ' rejected the API credentials.');
  }
  if (!response.ok) {
    throw new AppError(502, service + ' is unavailable. Please try again.');
  }
  try {
    return await response.json();
  } catch {
    throw new AppError(502, service + ' returned an invalid response.');
  }
}

function cleanName(name) {
  return name.trim().toLowerCase().normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '');
}

async function getWeather(input, fetchImpl = fetch) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new AppError(400, 'Please enter a country name.');
  }
  const country = input.trim();
  if (country.length > 100) {
    throw new AppError(400, 'Please enter a shorter country name.');
  }

  const geoUrl = new URL(GEOCODING_API);
  geoUrl.search = new URLSearchParams({
    name: country, count: '20', language: 'en', format: 'json'
  });
  const geo = await requestJson(geoUrl, fetchImpl, 'Geocoding API');
  if (!geo || typeof geo !== 'object' || geo.error ||
      (geo.results && !Array.isArray(geo.results))) {
    throw new AppError(502, 'Geocoding API returned an invalid response.');
  }

  // GeoNames PCL* features describe countries or political entities,
  // not towns which happen to have the same name.
  const countries = (geo.results || []).filter(item =>
    typeof item?.feature_code === 'string' &&
    item.feature_code.startsWith('PCL')
  );
  const exact = countries.filter(item =>
    [item.name, item.country].some(name =>
      typeof name === 'string' && cleanName(name) === cleanName(country)
    )
  );
  const candidates = exact.length ? exact : countries;
  if (candidates.length === 0) {
    throw new AppError(404, 'Country not found. Check the spelling.');
  }
  if (candidates.length > 1) {
    throw new AppError(400, 'More than one country matches. Enter the full name.');
  }
  const place = candidates[0];
  const { latitude, longitude } = place;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new AppError(502, 'The geocoding result has no valid coordinates.');
  }

  const weatherUrl = new URL(WEATHER_API);
  weatherUrl.search = new URLSearchParams({
    latitude: String(latitude), longitude: String(longitude),
    current: 'temperature_2m', temperature_unit: 'celsius'
  });
  const weather = await requestJson(weatherUrl, fetchImpl, 'Weather API');
  const temperature = weather?.current?.temperature_2m;
  if (!Number.isFinite(temperature)) {
    throw new AppError(502, 'Weather API returned no valid temperature.');
  }
  return { country: place.name || country, latitude, longitude, temperature };
}
module.exports = { getWeather };
