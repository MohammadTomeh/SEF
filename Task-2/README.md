# Task 2 — Country Weather CLI

A Node.js terminal app that uses World Bank Country API for country coordinates and
Open-Meteo for current temperature.

## Run
Node.js 18 or newer, internet connection.

```sh
npm start
```

Enter an English country name (for example, Egypt, Palestine, Jordan, or Japan).
The application shows the current temperature in Celsius at the capital's
coordinates. If no coordinates are returned, it displays a clear error.
A country does not have a single exact temperature, so the location is printed.

No npm dependencies or API key are needed for this non-commercial educational
use. HTTP 401/403 responses (including rejected tokens/access) are handled
explicitly, although these public endpoints do not require a token.

## Test
```sh
npm test
```

Tests use simulated HTTP responses, not live temperatures. The suite tests
success, invalid input, not-found results, authorization failure, unavailable
API, network issues, invalid JSON, and missing data.

Data sources:
- World Bank Country API: https://datahelpdesk.worldbank.org/knowledgebase/articles/898590-country-api-queries
- Open-Meteo forecast API (CC BY 4.0): https://open-meteo.com/en/docs
