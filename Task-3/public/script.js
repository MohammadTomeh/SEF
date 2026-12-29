const form = document.getElementById('weather-form');
const input = document.getElementById('country-input');
const button = document.getElementById('submit-button');
const buttonLabel = document.getElementById('button-label');
const spinner = button.querySelector('.spinner');
const status = document.getElementById('status');
const errorBox = document.getElementById('error');
const results = document.getElementById('results');

function setLoading(loading) {
  button.disabled = loading;
  input.readOnly = loading;
  spinner.hidden = !loading;
  buttonLabel.textContent = loading ? 'Loading...' : 'Get Weather';
  form.setAttribute('aria-busy', String(loading));
  status.textContent = loading ? 'Fetching weather...' : '';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const country = input.value.trim();
  errorBox.hidden = true;
  results.hidden = true;

  if (!country) {
    errorBox.textContent = 'Please enter a country name.';
    errorBox.hidden = false;
    return;
  }

  setLoading(true);
  try {
    const response = await fetch('/api/weather?country=' +
                                 encodeURIComponent(country));
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not get the weather.');
    }

    document.getElementById('country').textContent = data.country;
    document.getElementById('latitude').textContent =
      Number(data.latitude).toFixed(4);
    document.getElementById('longitude').textContent =
      Number(data.longitude).toFixed(4);
    document.getElementById('temperature').textContent =
      Number(data.temperature).toFixed(1) + '°C';
    results.hidden = false;
  } catch (error) {
    errorBox.textContent = error instanceof TypeError
      ? 'Network error. Check your connection and try again.'
      : error.message;
    errorBox.hidden = false;
  } finally {
    setLoading(false);
    status.textContent = results.hidden ? 'Weather request failed.'
                                        : 'Weather results are ready.';
  }
});
