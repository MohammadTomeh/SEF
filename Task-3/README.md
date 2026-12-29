# Backend Task 3 — Weather App

Simple Node.js + Express application based on the supplied screen recording.
Type a country, press Get Weather, and get its country name, latitude,
longitude, and current temperature (°C). A loading state and clear error
message appear when needed.

## Run

Requirements: Node.js 18 or later, npm and internet access.

1. Extract the ZIP and open a terminal in the project folder.
2. Run:

   npm ci
   npm start

3. Open http://localhost:3000 in your browser.
4. Try Syria and Germany, then an invalid name like not-a-country-xyz.

No API key is needed for the free non-commercial Open-Meteo APIs.
Coordinates are a representative country point, not an average over the
whole country. They may differ from the video because the video appears
to use another geocoding provider. Temperature is queried live and changes.

## Files

- app.js: Express server, static frontend, and /api/weather route.
- weather.js: geocoding request, country selection, weather request,
  input validation, and error handling.
- public/index.html: country search form and results.
- public/style.css: weather-themed responsive glass card.
- public/script.js: browser request, loading state, results, and errors.
- test/weather.test.js: HTTP-level tests with controlled API replies.

## Backend endpoint

GET /api/weather?country=Germany

Successful JSON fields: country, latitude, longitude, temperature.

HTTP errors:
- 400: missing/invalid/ambiguous input
- 404: country not found
- 502: upstream API failure, credential error, or invalid API response
- 503: network failure
- 504: provider timeout
- 500: unexpected server error

Run npm test for repeatable, offline tests. The tests replace external
provider replies but exercise real Express routes over HTTP. The actual
weather app uses live APIs, not mocked responses.

## APIs and attribution

Open-Meteo geocoding: https://open-meteo.com/en/docs/geocoding-api
Open-Meteo weather forecast: https://open-meteo.com/en/docs
Express static files: https://expressjs.com/en/starter/static-files/

Geocoding uses GeoNames feature codes to distinguish countries (PCL*)
from cities. Weather uses the current temperature_2m field.
Weather and location attribution appear in the webpage footer.
