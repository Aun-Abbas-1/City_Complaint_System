document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("complaint-form");
  const params = new URLSearchParams(location.search);
  const editId = params.get("edit");
  const center = [33.6844, 73.0479];
  const map = L.map("complaint-picker-map").setView(center, 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
  let marker = null;
  const setLocation = (lat, lng) => {
    document.getElementById("latitude").value = Number(lat).toFixed(7);
    document.getElementById("longitude").value = Number(lng).toFixed(7);
    document.getElementById("coordinate-readout").textContent = `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
    if (marker) marker.setLatLng([lat,lng]); else marker = L.marker([lat,lng], {draggable:true}).addTo(map);
    marker.off("dragend").on("dragend", event => setLocation(event.target.getLatLng().lat,event.target.getLatLng().lng));
  };
  map.on("click", event => setLocation(event.latlng.lat,event.latlng.lng));
  document.getElementById("locate-me").addEventListener("click", () => {
    if (!navigator.geolocation) return Civic.alert("#form-alert", "Location services are not available in this browser.");
    navigator.geolocation.getCurrentPosition(position => { const p = [position.coords.latitude,position.coords.longitude]; map.setView(p,16); setLocation(...p); }, () => Civic.alert("#form-alert", "Could not read your location. You can still choose a point on the map."), {enableHighAccuracy:true, timeout:10000});
  });
  if (editId) {
    document.getElementById("form-title").textContent = "Edit your report";
    form.querySelector(".button-label").textContent = "Save changes";
    try {
      const item = await Civic.api(`/api/complaints/${encodeURIComponent(editId)}`);
      ["title","category","description","address"].forEach(key => { document.getElementById(key).value = item[key] || ""; });
      if (item.latitude != null && item.longitude != null) { map.setView([item.latitude,item.longitude],16); setLocation(item.latitude,item.longitude); }
    } catch (error) { Civic.alert("#form-alert", error.message); }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const latitude = document.getElementById("latitude").value;
    const longitude = document.getElementById("longitude").value;
    if (!latitude || !longitude) return Civic.alert("#form-alert", "Please click the map to select the issue location.");
    const payload = {title:document.getElementById("title").value.trim(), description:document.getElementById("description").value.trim(), category:document.getElementById("category").value, address:document.getElementById("address").value.trim(), latitude:Number(latitude), longitude:Number(longitude)};
    const button = form.querySelector("button[type=submit]"); Civic.setBusy(button,true);
    try {
      await Civic.api(editId ? `/api/complaints/${encodeURIComponent(editId)}` : "/api/complaints", {method:editId ? "PUT" : "POST", body:JSON.stringify(payload)});
      window.location.assign("/complaints?submitted=1");
    } catch (error) { Civic.alert("#form-alert", error.message); }
    finally { Civic.setBusy(button,false); }
  });
  setTimeout(() => map.invalidateSize(),100);
});
