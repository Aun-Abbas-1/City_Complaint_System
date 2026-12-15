document.addEventListener("DOMContentLoaded", () => {
  const element = document.getElementById("landing-map");
  if (!element || !window.L) return;
  const map = L.map(element, {scrollWheelZoom:false, zoomControl:true}).setView([33.6844, 73.0479], 11);
  const base = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  const points = L.layerGroup().addTo(map);
  Civic.api("/api/map/complaints").then(items => {
    items.filter(item => item.latitude != null && item.longitude != null && item.latitude !== "" && item.longitude !== "" && Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))).forEach(item => {
      L.circleMarker([item.latitude,item.longitude], {radius:7, color:"#fff", weight:2, fillColor:item.status === "Resolved" ? "#24866e" : item.status === "Rejected" ? "#c44e5b" : item.status === "In Progress" ? "#3886bd" : "#df9a34", fillOpacity:.95}).addTo(points).bindPopup(Civic.esc(item.title));
    });
    if (points.getLayers().length) map.fitBounds(points.getBounds().pad(.2), {maxZoom:13});
  }).catch(() => {});
  L.control.layers({"OpenStreetMap":base}, {"Reported issues":points}).addTo(map);
});
