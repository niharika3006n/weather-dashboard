// weather dashboard - main logic

const API_KEY = "67b797494ad2f83f6edc2c6998cd6850";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// grabbing all the elements i need
const cityInput       = document.getElementById("cityInput");
const searchBtn       = document.getElementById("searchBtn");
const locationBtn     = document.getElementById("locationBtn");
const errorMsg        = document.getElementById("errorMsg");
const loader          = document.getElementById("loader");
const weatherCard     = document.getElementById("weatherCard");
const cityName        = document.getElementById("cityName");
const weatherDate     = document.getElementById("weatherDate");
const weatherIconEl   = document.getElementById("weatherIcon");
const temperature     = document.getElementById("temperature");
const weatherDesc     = document.getElementById("weatherDesc");
const humidity        = document.getElementById("humidity");
const windSpeed       = document.getElementById("windSpeed");
const feelsLike       = document.getElementById("feelsLike");
const celsiusBtn      = document.getElementById("celsiusBtn");
const fahrenheitBtn   = document.getElementById("fahrenheitBtn");
const forecastSection = document.getElementById("forecastSection");
const forecastCards   = document.getElementById("forecastCards");
const heroSection     = document.getElementById("heroSection");
const suggestBtns     = document.querySelectorAll(".suggest-btn");

// keeping track of temp and unit so toggle works correctly
let currentTempC   = null;
let feelsLikeTempC = null;
let isCelsius      = true;
let lastCity       = "";


// maps openweathermap icon codes to animated svg icons
// found this library online, looks way better than default icons
function getAnimatedIcon(iconCode) {
  const base = "https://basmilius.github.io/weather-icons/production/fill/all/";

  const map = {
    "01d": "clear-day.svg",
    "01n": "clear-night.svg",
    "02d": "partly-cloudy-day.svg",
    "02n": "partly-cloudy-night.svg",
    "03d": "cloudy.svg",
    "03n": "cloudy.svg",
    "04d": "overcast-day.svg",
    "04n": "overcast-night.svg",
    "09d": "partly-cloudy-day-drizzle.svg",
    "09n": "partly-cloudy-night-drizzle.svg",
    "10d": "partly-cloudy-day-rain.svg",
    "10n": "partly-cloudy-night-rain.svg",
    "11d": "thunderstorms-day-rain.svg",
    "11n": "thunderstorms-night-rain.svg",
    "13d": "partly-cloudy-day-snow.svg",
    "13n": "partly-cloudy-night-snow.svg",
    "50d": "mist.svg",
    "50n": "mist.svg",
  };

  return base + (map[iconCode] || "not-available.svg");
}


// collapses the hero section after first search
// keeps the search bar but hides the title/icon/suggestions
function hideHero() {
  heroSection.style.minHeight = "0";
  heroSection.style.padding   = "0";

  const heroIcon     = heroSection.querySelector(".hero-icon-wrap");
  const heroTitle    = heroSection.querySelector(".hero-title");
  const heroSubtitle = heroSection.querySelector(".hero-subtitle");
  const suggestions  = heroSection.querySelector(".suggestions");

  [heroIcon, heroTitle, heroSubtitle, suggestions].forEach(el => {
    if (el) {
      el.style.transition = "opacity 0.4s ease, transform 0.4s ease";
      el.style.opacity    = "0";
      el.style.transform  = "translateY(-10px)";
      setTimeout(() => el.style.display = "none", 400);
    }
  });

  const searchSection = heroSection.querySelector(".search-section");
  if (searchSection) {
    searchSection.style.transition = "all 0.4s ease";
    searchSection.style.marginTop  = "20px";
  }
}

function showLoader() {
  loader.classList.remove("hidden");
  weatherCard.classList.add("hidden");
  forecastSection.classList.add("hidden");
  errorMsg.classList.add("hidden");
}

function hideLoader() {
  loader.classList.add("hidden");
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove("hidden");
  weatherCard.classList.add("hidden");
  forecastSection.classList.add("hidden");
}

// formats date nicely e.g. "Wednesday, 11 March 2026"
function formatDate(dateObj) {
  return dateObj.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function toFahrenheit(celsius) {
  return Math.round((celsius * 9) / 5 + 32);
}

// wind speed comes in m/s from API, converting to km/h
function msToKmh(ms) {
  return Math.round(ms * 3.6);
}

// used to decide whether to show rain % in forecast
function isWetOrCloudy(iconCode) {
  const wetCodes = ["03d","03n","04d","04n","09d","09n","10d","10n","11d","11n","13d","13n","50d","50n"];
  return wetCodes.includes(iconCode);
}


// fills in the main weather card with API data
function displayCurrentWeather(data) {
  currentTempC   = Math.round(data.main.temp);
  feelsLikeTempC = Math.round(data.main.feels_like);
  lastCity       = data.name;

  cityName.textContent    = `${data.name}, ${data.sys.country}`;
  weatherDate.textContent = formatDate(new Date());
  weatherIconEl.src       = getAnimatedIcon(data.weather[0].icon);
  weatherIconEl.alt       = data.weather[0].description;

  updateTemperatureDisplay();

  weatherDesc.textContent = data.weather[0].description;
  humidity.textContent    = `${data.main.humidity}%`;
  windSpeed.textContent   = `${msToKmh(data.wind.speed)} km/h`;

  weatherCard.classList.remove("hidden");
}

// separated this so i can call it without re-fetching when toggling units
function updateTemperatureDisplay() {
  if (currentTempC === null) return;

  if (isCelsius) {
    temperature.textContent = `${currentTempC}°`;
    feelsLike.textContent   = `${feelsLikeTempC}°C`;
  } else {
    temperature.textContent = `${toFahrenheit(currentTempC)}°`;
    feelsLike.textContent   = `${toFahrenheit(feelsLikeTempC)}°F`;
  }
}

// builds the 5 forecast cards from API data
function displayForecast(data) {
  forecastCards.innerHTML = "";

  // API gives weather every 3hrs, filtering to just get midday reading
  const dailyForecasts = data.list.filter((item) =>
    item.dt_txt.includes("12:00:00")
  );

  dailyForecasts.forEach((day) => {
    const dayName    = new Date(day.dt_txt).toLocaleDateString("en-GB", { weekday: "short" });
    const tempC      = Math.round(day.main.temp);
    const tempShow   = isCelsius ? `${tempC}°C` : `${toFahrenheit(tempC)}°F`;
    const iconCode   = day.weather[0].icon;
    const desc       = day.weather[0].description;
    const hum        = day.main.humidity;
    const wind       = msToKmh(day.wind.speed);

    // pop = probability of precipitation (0 to 1), converting to %
    const rainChance = Math.round((day.pop || 0) * 100);
    const showRain   = isWetOrCloudy(iconCode) && rainChance > 0;

    const card = document.createElement("div");
    card.classList.add("forecast-card");

    card.innerHTML = `
      <p class="forecast-day">${dayName}</p>
      <img class="forecast-icon" src="${getAnimatedIcon(iconCode)}" alt="${desc}" />
      <p class="forecast-temp">${tempShow}</p>
      <p class="forecast-desc">${desc}</p>
      <div class="forecast-details">
        <div class="fc-detail">
          <span class="fc-icon">💧</span>
          <span>${hum}%</span>
        </div>
        <div class="fc-detail">
          <span class="fc-icon">💨</span>
          <span>${wind} km/h</span>
        </div>
        ${showRain ? `
        <div class="fc-detail fc-rain">
          <span class="fc-icon">🌧️</span>
          <span>${rainChance}% rain</span>
        </div>` : ""}
      </div>
    `;

    forecastCards.appendChild(card);
  });

  forecastSection.classList.remove("hidden");
}


// fetches weather by city name
async function fetchWeatherByCity(city) {
  showLoader();
  hideHero();

  try {
    const wRes = await fetch(`${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric`);

    // throws if city doesn't exist
    if (!wRes.ok) throw new Error("City not found");

    const wData = await wRes.json();
    displayCurrentWeather(wData);

    const fRes  = await fetch(`${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=metric`);
    const fData = await fRes.json();
    displayForecast(fData);

  } catch (error) {
    showError("City not found. Please check the spelling and try again.");
  } finally {
    // always hide loader whether it worked or not
    hideLoader();
  }
}

// same as above but uses lat/lon instead of city name
async function fetchWeatherByCoords(lat, lon) {
  showLoader();
  hideHero();

  try {
    const wRes  = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
    const wData = await wRes.json();
    displayCurrentWeather(wData);

    const fRes  = await fetch(`${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
    const fData = await fRes.json();
    displayForecast(fData);

  } catch (error) {
    showError("Could not fetch weather for your location. Please try again.");
  } finally {
    hideLoader();
  }
}


// search on button click
searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (city === "") { showError("Please enter a city name."); return; }
  fetchWeatherByCity(city);
});

// also search when user hits enter
cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchBtn.click();
});

// get user's location from browser
locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
    ()    => showError("Location access denied. Please search by city name instead.")
  );
});

// popular city shortcut buttons
suggestBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const city = btn.getAttribute("data-city");
    cityInput.value = city;
    fetchWeatherByCity(city);
  });
});

// unit toggle - only re-fetches if there's already data showing
celsiusBtn.addEventListener("click", () => {
  if (isCelsius) return;
  isCelsius = true;
  celsiusBtn.classList.add("active-unit");
  fahrenheitBtn.classList.remove("active-unit");
  updateTemperatureDisplay();
  if (lastCity) fetchWeatherByCity(lastCity);
});

fahrenheitBtn.addEventListener("click", () => {
  if (!isCelsius) return;
  isCelsius = false;
  fahrenheitBtn.classList.add("active-unit");
  celsiusBtn.classList.remove("active-unit");
  updateTemperatureDisplay();
  if (lastCity) fetchWeatherByCity(lastCity);
});