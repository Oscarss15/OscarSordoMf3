// ==========================================
// METEOAPP - Lógica principal de la aplicación
// API: Open-Meteo (gratuita, sin clave)
// ==========================================

// --- Objeto: mapeo de códigos meteorológicos WMO a descripción e icono ---
const weatherCodes = {
    0:  { desc: 'Cielo despejado',          icon: '☀️' },
    1:  { desc: 'Principalmente despejado',  icon: '🌤️' },
    2:  { desc: 'Parcialmente nublado',      icon: '⛅' },
    3:  { desc: 'Nublado',                   icon: '☁️' },
    45: { desc: 'Niebla',                    icon: '🌫️' },
    48: { desc: 'Niebla helada',             icon: '🌫️' },
    51: { desc: 'Llovizna ligera',           icon: '🌦️' },
    53: { desc: 'Llovizna moderada',         icon: '🌦️' },
    55: { desc: 'Llovizna densa',            icon: '🌧️' },
    61: { desc: 'Lluvia ligera',             icon: '🌧️' },
    63: { desc: 'Lluvia moderada',           icon: '🌧️' },
    65: { desc: 'Lluvia intensa',            icon: '🌧️' },
    71: { desc: 'Nevada ligera',             icon: '🌨️' },
    73: { desc: 'Nevada moderada',           icon: '❄️' },
    75: { desc: 'Nevada intensa',            icon: '❄️' },
    80: { desc: 'Chubascos ligeros',         icon: '🌦️' },
    81: { desc: 'Chubascos moderados',       icon: '🌧️' },
    82: { desc: 'Chubascos intensos',        icon: '⛈️' },
    95: { desc: 'Tormenta',                  icon: '⛈️' },
    96: { desc: 'Tormenta con granizo',      icon: '⛈️' },
    99: { desc: 'Tormenta con granizo',      icon: '⛈️' },
};

// --- Array: ciudades populares con coordenadas precargadas ---
const popularCities = [
    { name: 'Madrid',    lat: 40.4168,  lon: -3.7038,  country: 'ES', region: 'Comunidad de Madrid' },
    { name: 'Barcelona', lat: 41.3874,  lon: 2.1686,   country: 'ES', region: 'Cataluña' },
    { name: 'Valencia',  lat: 39.4699,  lon: -0.3763,  country: 'ES', region: 'Valencia' },
    { name: 'Sevilla',   lat: 37.3891,  lon: -5.9845,  country: 'ES', region: 'Andalucía' },
    { name: 'Bilbao',    lat: 43.2630,  lon: -2.9350,  country: 'ES', region: 'País Vasco' },
    { name: 'Londres',   lat: 51.5074,  lon: -0.1278,  country: 'GB', region: 'England' },
    { name: 'París',     lat: 48.8566,  lon: 2.3522,   country: 'FR', region: 'Île-de-France' },
];

// --- Estado global de la aplicación ---
let currentCity = null;
let favorites    = JSON.parse(localStorage.getItem('meteoapp_favorites')) || [];
let darkMode     = localStorage.getItem('meteoapp_darkmode') === 'true';

console.log('MeteoApp iniciada');
console.log('Favoritos guardados:', favorites);
console.log('Modo oscuro activo:', darkMode);

// ==========================================
// INICIALIZACIÓN
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Aplicar preferencia de modo oscuro guardada
    applyDarkMode();

    // Renderizar accesos rápidos
    renderPopularCities();
    renderFavorites();

    // Cargar última ciudad buscada desde LocalStorage
    const lastCityRaw = localStorage.getItem('meteoapp_lastcity');
    if (lastCityRaw) {
        const lastCity = JSON.parse(lastCityRaw);
        console.log('Restaurando última ciudad visitada:', lastCity.name);
        loadWeather(lastCity);
    }

    // Registrar el Service Worker para funcionalidad PWA
    registerServiceWorker();
});

// ==========================================
// PWA: REGISTRO DEL SERVICE WORKER
// ==========================================

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(reg  => console.log('[SW] Registrado correctamente. Scope:', reg.scope))
            .catch(err => console.error('[SW] Error al registrar:', err));
    } else {
        console.warn('[SW] Service Workers no soportados en este navegador');
    }
}

// ==========================================
// API: GEOCODIFICACIÓN (ciudad → coordenadas)
// ==========================================

async function geocodeCity(cityName) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=es&format=json`;
    console.log('Geocodificando ciudad:', cityName);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Error de red: ${response.status}`);
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error('Ciudad no encontrada');
    }

    const r = data.results[0];
    console.log('Ciudad encontrada:', r.name, '|', r.latitude, r.longitude);

    return {
        name:    r.name,
        lat:     r.latitude,
        lon:     r.longitude,
        country: r.country_code || '',
        region:  r.admin1 || '',
    };
}

// ==========================================
// API: DATOS METEOROLÓGICOS (Open-Meteo)
// ==========================================

async function fetchWeather(lat, lon) {
    const params = [
        `latitude=${lat}`,
        `longitude=${lon}`,
        'current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weathercode',
        'daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum',
        'timezone=auto',
        'forecast_days=7',
    ].join('&');

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;
    console.log('Solicitando datos meteorológicos para:', lat, lon);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Error de API: ${response.status}`);
    }

    const data = await response.json();
    console.log('Datos recibidos de Open-Meteo:', data);
    return data;
}

// ==========================================
// LÓGICA PRINCIPAL: CARGAR EL TIEMPO
// ==========================================

async function loadWeather(city) {
    currentCity = city;
    showLoading(true);
    hideWeatherSection();

    try {
        const data = await fetchWeather(city.lat, city.lon);

        // Persistir en LocalStorage para recuperar tras recargar o modo offline
        localStorage.setItem('meteoapp_lastcity',    JSON.stringify(city));
        localStorage.setItem('meteoapp_lastweather', JSON.stringify(data));

        renderCurrentWeather(data, city);
        renderForecast(data);
        showWeatherSection();

        console.log('Tiempo cargado correctamente para:', city.name);
    } catch (error) {
        console.error('Error al cargar el tiempo:', error.message);

        // Intentar mostrar datos en caché si los hay
        const cachedWeather = localStorage.getItem('meteoapp_lastweather');
        const cachedCity    = localStorage.getItem('meteoapp_lastcity');

        if (cachedWeather && cachedCity) {
            const cachedData = JSON.parse(cachedWeather);
            const cachedCityObj = JSON.parse(cachedCity);
            renderCurrentWeather(cachedData, cachedCityObj);
            renderForecast(cachedData);
            showWeatherSection();
            showError('Sin conexión. Mostrando datos en caché.');
        } else {
            showError('No se pudo cargar el pronóstico. Comprueba tu conexión a Internet.');
        }
    } finally {
        showLoading(false);
    }
}

// ==========================================
// RENDER: TIEMPO ACTUAL
// ==========================================

function renderCurrentWeather(data, city) {
    const current = data.current;
    const code    = current.weathercode;
    const weather = weatherCodes[code] ?? { desc: 'Condición desconocida', icon: '🌡️' };

    // Construir nombre de ubicación
    const locationName = city.region ? `${city.name}, ${city.region}` : city.name;

    document.getElementById('city-name').textContent    = locationName;
    document.getElementById('country').textContent      = city.country || '';
    document.getElementById('weather-icon').textContent = weather.icon;
    document.getElementById('weather-desc').textContent = weather.desc;
    document.getElementById('temp-current').textContent = `${Math.round(current.temperature_2m)}°C`;
    document.getElementById('temp-feels').textContent   = `Sensación térmica: ${Math.round(current.apparent_temperature)}°C`;
    document.getElementById('humidity').textContent     = `${current.relative_humidity_2m}%`;
    document.getElementById('wind').textContent         = `${Math.round(current.wind_speed_10m)} km/h`;

    // Actualizar estado del botón de favorito
    updateFavButton();

    console.log('Tiempo actual renderizado. Temperatura:', current.temperature_2m, '°C');
}

// ==========================================
// RENDER: PRONÓSTICO 7 DÍAS
// ==========================================

function renderForecast(data) {
    const container = document.getElementById('forecast-cards');
    container.innerHTML = '';

    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

    data.daily.time.forEach((dateStr, i) => {
        const code    = data.daily.weathercode[i];
        const weather = weatherCodes[code] ?? { desc: 'Desconocido', icon: '🌡️' };
        const date    = new Date(dateStr + 'T00:00:00'); // evitar desfase de zona horaria
        const dayLabel = i === 0 ? 'Hoy' : dayNames[date.getDay()];

        // Crear tarjeta de día dinámicamente
        const card = document.createElement('article');
        card.className = 'forecast-card';
        card.setAttribute('role', 'listitem');
        card.setAttribute('aria-label', `${dayLabel}: ${weather.desc}, máxima ${Math.round(data.daily.temperature_2m_max[i])}°C`);

        card.innerHTML = `
            <p class="forecast-day">${dayLabel}</p>
            <span class="forecast-icon" aria-hidden="true">${weather.icon}</span>
            <p class="forecast-desc">${weather.desc}</p>
            <div class="forecast-temps">
                <span class="temp-max">${Math.round(data.daily.temperature_2m_max[i])}°</span>
                <span class="temp-min">${Math.round(data.daily.temperature_2m_min[i])}°</span>
            </div>
            <p class="forecast-rain">
                <i class="fas fa-tint" aria-hidden="true"></i>
                ${data.daily.precipitation_sum[i].toFixed(1)} mm
            </p>
        `;

        container.appendChild(card);
    });

    console.log('Pronóstico de 7 días renderizado. Días:', data.daily.time.length);
}

// ==========================================
// FAVORITOS (LocalStorage)
// ==========================================

function toggleFavorite() {
    if (!currentCity) return;

    const index = favorites.findIndex(f => f.name === currentCity.name);

    if (index === -1) {
        // Añadir a favoritos
        favorites.push(currentCity);
        console.log('Ciudad añadida a favoritos:', currentCity.name);
    } else {
        // Quitar de favoritos
        favorites.splice(index, 1);
        console.log('Ciudad eliminada de favoritos:', currentCity.name);
    }

    // Persistir lista en LocalStorage
    localStorage.setItem('meteoapp_favorites', JSON.stringify(favorites));
    console.log('Favoritos actualizados:', favorites.map(f => f.name));

    updateFavButton();
    renderFavorites();
}

function updateFavButton() {
    if (!currentCity) return;
    const isFav = favorites.some(f => f.name === currentCity.name);
    const btn   = document.getElementById('fav-btn');

    btn.innerHTML = isFav
        ? '<i class="fas fa-heart" aria-hidden="true"></i>'
        : '<i class="far fa-heart" aria-hidden="true"></i>';

    btn.classList.toggle('active', isFav);
    btn.setAttribute('aria-label', isFav ? 'Quitar de favoritos' : 'Añadir a favoritos');
}

function renderFavorites() {
    const container = document.getElementById('favorites-list');
    container.innerHTML = '';

    if (favorites.length === 0) {
        container.innerHTML = '<p class="empty-msg">Aún no tienes ciudades favoritas. Pulsa ♥ en el tiempo de una ciudad.</p>';
        return;
    }

    favorites.forEach(city => {
        const btn = document.createElement('button');
        btn.className = 'city-chip';
        btn.textContent = city.name;
        btn.setAttribute('role', 'listitem');
        btn.setAttribute('aria-label', `Ver el tiempo de ${city.name}`);
        btn.addEventListener('click', () => loadWeather(city));
        container.appendChild(btn);
    });

    console.log('Favoritos renderizados:', favorites.length);
}

// ==========================================
// CIUDADES POPULARES
// ==========================================

function renderPopularCities() {
    const container = document.getElementById('popular-list');
    container.innerHTML = '';

    popularCities.forEach(city => {
        const btn = document.createElement('button');
        btn.className = 'city-chip';
        btn.textContent = city.name;
        btn.setAttribute('role', 'listitem');
        btn.setAttribute('aria-label', `Ver el tiempo de ${city.name}`);
        btn.addEventListener('click', () => loadWeather(city));
        container.appendChild(btn);
    });

    console.log('Ciudades populares renderizadas:', popularCities.length);
}

// ==========================================
// BÚSQUEDA
// ==========================================

async function handleSearch(e) {
    e.preventDefault();

    const input    = document.getElementById('search-input');
    const cityName = input.value.trim();

    if (!cityName) return;

    console.log('Búsqueda iniciada por el usuario:', cityName);
    showLoading(true);

    try {
        const city = await geocodeCity(cityName);
        await loadWeather(city);
        input.value = '';
    } catch (error) {
        console.error('Error en búsqueda:', error.message);
        showError('Ciudad no encontrada. Prueba con otro nombre o en inglés.');
        showLoading(false);
    }
}

// ==========================================
// MODO OSCURO (LocalStorage)
// ==========================================

function toggleDarkMode() {
    darkMode = !darkMode;
    localStorage.setItem('meteoapp_darkmode', String(darkMode));
    applyDarkMode();
    console.log('Modo oscuro:', darkMode ? 'activado' : 'desactivado');
}

function applyDarkMode() {
    document.documentElement.classList.toggle('dark', darkMode);

    const btn = document.getElementById('dark-mode-btn');
    if (!btn) return;

    btn.innerHTML = darkMode
        ? '<i class="fas fa-sun" aria-hidden="true"></i>'
        : '<i class="fas fa-moon" aria-hidden="true"></i>';

    btn.setAttribute('aria-label', darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
}

// ==========================================
// UTILIDADES DE INTERFAZ
// ==========================================

function showLoading(visible) {
    document.getElementById('loading').classList.toggle('hidden', !visible);
}

function showWeatherSection() {
    document.getElementById('weather-section').classList.remove('hidden');
}

function hideWeatherSection() {
    document.getElementById('weather-section').classList.add('hidden');
}

function showError(message) {
    const el = document.getElementById('error-msg');
    el.textContent = message;
    el.classList.remove('hidden');

    // Ocultar automáticamente tras 4 segundos
    setTimeout(() => el.classList.add('hidden'), 4000);
}

// ==========================================
// EVENT LISTENERS
// ==========================================

document.getElementById('search-form').addEventListener('submit', handleSearch);
document.getElementById('dark-mode-btn').addEventListener('click', toggleDarkMode);
document.getElementById('fav-btn').addEventListener('click', toggleFavorite);
