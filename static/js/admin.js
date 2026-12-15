document.addEventListener("DOMContentLoaded", async () => {
  let complaints = [];
  const table = document.getElementById("admin-table");
  const statuses = Civic.statuses;
  const statusColor = {"Pending":"#df9a34","In Progress":"#3886bd","Resolved":"#24866e","Rejected":"#c44e5b"};
  const renderTable = () => {
    const status = document.getElementById("admin-status-filter").value;
    const category = document.getElementById("admin-category-filter").value;
    const rows = complaints.filter(item => (!status || item.status === status) && (!category || item.category === category));
    document.getElementById("admin-count").textContent = `${rows.length} ${rows.length === 1 ? "report" : "reports"}`;
    if (!rows.length) { table.innerHTML = '<div class="empty-state"><i class="bi bi-inbox"></i><h3>No matching reports</h3><p>Change the filters to see other complaints.</p></div>'; return; }
    table.innerHTML = `<table class="table align-middle data-table mb-0"><thead><tr><th>ID</th><th>Report</th><th>Citizen</th><th>Submitted</th><th>Status</th><th>Update status</th></tr></thead><tbody>${rows.map(item => `<tr><td class="text-secondary">#${item.id}</td><td><strong>${Civic.esc(item.title)}</strong><small class="d-block text-secondary">${Civic.esc(item.category)} · ${Civic.esc(item.address)}</small></td><td>${Civic.esc(item.citizen_name || "Citizen")}</td><td>${Civic.date(item.created_at)}</td><td>${Civic.badge(item.status)}</td><td><select class="form-select form-select-sm status-select" data-id="${item.id}" aria-label="Update status for report ${item.id}">${statuses.map(value => `<option ${item.status === value ? "selected" : ""}>${value}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table>`;
  };
  const renderChart = stats => {
    const entries = [["Pending",stats.pending],["In Progress",stats.in_progress],["Resolved",stats.resolved],["Rejected",stats.rejected]];
    const max = Math.max(1,...entries.map(([,value]) => Number(value)||0));
    document.getElementById("status-chart").innerHTML = entries.map(([name,value]) => `<div class="chart-row"><div class="d-flex justify-content-between"><span>${Civic.esc(name)}</span><strong>${Number(value)||0}</strong></div><div class="chart-track"><span style="width:${Math.min(100,(Number(value)||0)/max*100)}%;background:${statusColor[name]}"></span></div></div>`).join("");
  };
  const populateCategories = () => {
    const select = document.getElementById("admin-category-filter");
    [...new Set(complaints.map(item => item.category).filter(Boolean))].sort().forEach(value => select.add(new Option(value,value)));
  };
  const load = async () => {
    try {
      const [stats, records] = await Promise.all([Civic.api("/api/admin/dashboard"),Civic.api("/api/complaints")]);
      complaints = records;
      [["a-total",stats.total_complaints],["a-pending",stats.pending],["a-progress",stats.in_progress],["a-resolved",stats.resolved],["a-rejected",stats.rejected],["a-citizens",stats.total_citizens]].forEach(([id,value]) => document.getElementById(id).textContent = value ?? 0);
      renderChart(stats); populateCategories(); renderTable();
      const map = L.map("admin-mini-map", {zoomControl:false, attributionControl:false}).setView([33.6844,73.0479],11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:19}).addTo(map);
      const points = records.filter(item => item.latitude != null && item.longitude != null && item.latitude !== "" && item.longitude !== "" && Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude)));
      points.forEach(item => L.circleMarker([item.latitude,item.longitude],{radius:6,color:"#fff",weight:2,fillColor:statusColor[item.status]||"#24866e",fillOpacity:.95}).addTo(map).bindPopup(Civic.esc(item.title)));
      if (points.length) map.fitBounds(L.featureGroup(points.map(item => L.marker([item.latitude,item.longitude])).concat([])).getBounds().pad(.2),{maxZoom:13});
      setTimeout(() => map.invalidateSize(),100);
    } catch (error) { Civic.alert("#admin-alert", error.message); if (error.status === 401 || error.status === 403) window.location.assign("/login"); }
  };
  document.getElementById("admin-status-filter").addEventListener("change",renderTable);
  document.getElementById("admin-category-filter").addEventListener("change",renderTable);
  table.addEventListener("change", async event => {
    const select = event.target.closest("[data-id]"); if (!select) return;
    const item = complaints.find(row => row.id === Number(select.dataset.id)); if (!item) return;
    const previous = item.status; select.disabled = true;
    try { await Civic.api(`/api/complaints/${item.id}`,{method:"PUT",body:JSON.stringify({status:select.value})}); item.status = select.value; Civic.toast(`Report #${item.id} updated.`); renderTable(); }
    catch (error) { select.value = previous; select.disabled = false; Civic.alert("#admin-alert",error.message); }
  });
  load();
});
