document.addEventListener("DOMContentLoaded", () => {
  const map = L.map("issues-map", {zoomControl:true}).setView([33.6844,73.0479],11);
  const base = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
  const points = L.layerGroup().addTo(map);
  L.control.layers({"OpenStreetMap":base},{"Complaint locations":points},{collapsed:false}).addTo(map);
  const colors = {"Pending":"#df9a34","In Progress":"#3886bd","Resolved":"#24866e","Rejected":"#c44e5b"};
  const load = async () => {
    const button = document.getElementById("refresh-map"); button.disabled = true;
    try {
      const records = await Civic.api("/api/map/complaints"); points.clearLayers();
      const valid = records.filter(item => item.latitude != null && item.longitude != null && item.latitude !== "" && item.longitude !== "" && Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude)) && Number(item.latitude) >= -90 && Number(item.latitude) <= 90 && Number(item.longitude) >= -180 && Number(item.longitude) <= 180);
      valid.forEach(item => {
        const marker = L.circleMarker([Number(item.latitude),Number(item.longitude)],{radius:9,color:"#fff",weight:2,fillColor:colors[item.status]||"#61758a",fillOpacity:.96});
        marker.bindPopup(`<div class="map-popup"><strong>#${item.id} · ${Civic.esc(item.title)}</strong><span>${Civic.esc(item.category)}</span><span>${Civic.esc(item.address)}</span>${Civic.badge(item.status)}</div>`).addTo(points);
      });
      document.getElementById("map-report-count").textContent = valid.length;
      if (valid.length) map.fitBounds(points.getBounds().pad(.12),{maxZoom:14});
      else map.setView([33.6844,73.0479],11);
      document.getElementById("map-alert").innerHTML = "";
    } catch (error) { Civic.alert("#map-alert",error.message); if (error.status === 401) window.location.assign("/login"); }
    finally { button.disabled = false; }
  };
  document.getElementById("refresh-map").addEventListener("click",load);
  load();
});
