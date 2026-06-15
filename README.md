# MeteoApp 🌤️

🔗 **Repositorio:** https://github.com/Oscarss15/OscarSordoMf3  
🌐 **Aplicación en vivo:** https://oscarss15.github.io/OscarSordoMf3/

Aplicación web progresiva (PWA) de pronóstico meteorológico desarrollada para la Prueba Práctica **MF0493_3** del módulo de Desarrollo Web.

## Descripción

MeteoApp permite consultar el tiempo actual y el pronóstico para los próximos 7 días de cualquier ciudad del mundo. Los datos se obtienen en tiempo real de la API pública **Open-Meteo** (gratuita, sin clave de API).

## Características

- **Búsqueda de ciudades** por nombre con geocodificación automática
- **Acceso rápido** a ciudades populares (Madrid, Barcelona, Londres…)
- **Pronóstico actual**: temperatura, sensación térmica, humedad, viento
- **Pronóstico 7 días**: máxima, mínima y precipitación de cada día
- **Favoritos** guardados en LocalStorage (persisten entre sesiones)
- **Modo oscuro** con preferencia guardada en LocalStorage
- **Funcionamiento offline**: muestra los últimos datos cacheados sin conexión
- **Instalable** como app nativa en móvil y escritorio (PWA)

## Tecnologías

| Capa        | Tecnología                                   |
|-------------|----------------------------------------------|
| Maquetación | HTML5 semántico                              |
| Estilos     | CSS3 con variables, Grid, Flexbox, animaciones |
| Lógica      | JavaScript ES2020 (vanilla, sin frameworks)  |
| Fuentes     | Google Fonts – Poppins                       |
| Iconos      | Font Awesome 6                               |
| API         | [Open-Meteo](https://open-meteo.com/)        |
| PWA         | Web App Manifest + Service Worker            |
| Despliegue  | GitHub Pages                                 |

## Estructura del proyecto

```
ExamenMF3OscarSordo/
├── index.html          # Página principal (HTML semántico)
├── manifest.json       # Manifiesto PWA
├── sw.js               # Service Worker (caché y offline)
├── css/
│   └── styles.css      # Estilos, variables CSS, responsive, animaciones
├── js/
│   └── app.js          # Lógica de la app, API, LocalStorage
├── icons/
│   ├── icon-192.svg    # Icono PWA 192×192
│   └── icon-512.svg    # Icono PWA 512×512
└── README.md           # Documentación
```

## API utilizada

**Open-Meteo** — API meteorológica gratuita y de código abierto, sin necesidad de clave.

- Geocodificación: `https://geocoding-api.open-meteo.com/v1/search`
- Pronóstico: `https://api.open-meteo.com/v1/forecast`

## Cómo ejecutar en local

1. Clona el repositorio:
   ```bash
   git clone https://github.com/Oscarss15/OscarSordoMf3.git
   ```
2. Abre `index.html` directamente en el navegador **o** usa un servidor local:
   ```bash
   npx serve .
   ```
   > El Service Worker requiere HTTPS o `localhost` para funcionar.

## Despliegue

La aplicación está desplegada en **GitHub Pages**:

🔗 [Ver aplicación en vivo](https://oscarss15.github.io/OscarSordoMf3/)

## Accesibilidad

- Atributo `alt` en todas las imágenes
- Jerarquía de encabezados correcta (h1 → h2)
- Etiquetas `aria-label` y `aria-live` para lectores de pantalla
- Contraste de colores suficiente en ambos modos
- Navegación completa por teclado (`:focus-visible`)
- Diseño responsive para móvil, tablet y escritorio

## Autor

**Oscar Sordo** — Prueba Práctica MF0493_3 · Dicampus
