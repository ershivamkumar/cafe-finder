let map;
let markers;
let currentLocation = [19.076, 72.8777]; // Mumbai default
let radius = 1500;
let currentType = 'cafe';

// Init map
window.onload = () => {
  map = L.map('map').setView(currentLocation, 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  markers = L.markerClusterGroup();
  map.addLayer(markers);

  // Try geolocation
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      currentLocation = [pos.coords.latitude, pos.coords.longitude];
      map.setView(currentLocation, 14);
      searchCafes();
    });
  } else {
    searchCafes();
  }

  // Search form
  document.getElementById('searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const query = document.getElementById('locationInput').value.trim();
    if (!query) return;
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}, India`)
      .then(res => res.json())
      .then(data => {
        if (data.length > 0) {
          currentLocation = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
          map.setView(currentLocation, 14);
          searchCafes();
        } else {
          alert('Location not found');
        }
      });
  });

  // Filter buttons
  document.querySelectorAll('#filters button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#filters button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentType = btn.dataset.type;
      searchCafes();
    });
  });

  // Expand search radius
  document.getElementById('moreResults').addEventListener('click', () => {
    radius += 1000;
    searchCafes();
  });
};

function searchCafes() {
  const [lat, lon] = currentLocation;
  const query = `[
    out:json][timeout:25];
    nwr["amenity"="${currentType}"](around:${radius},${lat},${lon});
    out center;
  `;

  fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: query
  })
    .then(res => res.json())
    .then(data => {
      markers.clearLayers();
      document.getElementById('resultsList').innerHTML = '';

      if (!data.elements.length) {
        document.getElementById('resultsList').innerHTML = '<li>No results found</li>';
        return;
      }

      data.elements.forEach(place => {
        const lat = place.lat || place.center?.lat;
        const lon = place.lon || place.center?.lon;
        if (!lat || !lon) return;

        const name = place.tags.name || 'Unnamed';
        const marker = L.marker([lat, lon]);
        marker.bindPopup(`<b>${name}</b><br/>Type: ${currentType}`);
        markers.addLayer(marker);

        const li = document.createElement('li');
        li.textContent = name;
        li.onclick = () => {
          map.setView([lat, lon], 18);
          marker.openPopup();
        };
        document.getElementById('resultsList').appendChild(li);
      });
    })
    .catch(err => console.error(err));
}