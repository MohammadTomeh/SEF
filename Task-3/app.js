const express = require('express');
const path = require('node:path');
const { getWeather } = require('./weather');

function createApp(fetchImpl = fetch) {
  const app = express();
  app.use(express.static(path.join(__dirname, 'public')));

  // The browser calls this route whenever the user submits the form.
  app.get('/api/weather', async (req, res) => {
    try {
      const weather = await getWeather(req.query.country, fetchImpl);
      res.json(weather);
    } catch (error) {
      // Keep internal error details and credentials out of responses.
      const status = error.status || 500;
      const message = error.status ? error.message
        : 'An unexpected error occurred. Please try again.';
      res.status(status).json({ error: message });
    }
  });

  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => {
    console.log('Weather App: http://localhost:' + port);
  });
}
module.exports = { createApp };
