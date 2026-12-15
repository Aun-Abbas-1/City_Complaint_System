document.addEventListener("DOMContentLoaded", () => {
  let all = [];
  const root = document.getElementById("complaint-table");
  const render = () => {
    const filter = document.getElementById("status-filter").value;
    const rows = all.filter(item => !filter || item.status === filter);
    document.getElementById("complaint-count").textContent = `${rows.length} ${rows.length === 1 ? "report" : "reports"}`;
    if (!rows.length) { root.innerHTML = '<div class="empty-state"><i class="bi bi-inbox"></i><h3>No matching reports</h3><p>Try another status filter or submit a new report.</p></div>'; return; }
    root.innerHTML = `<table class="table align-middle data-table mb-0"><thead><tr><th>ID</th><th>Issue</th><th>Address</th><th>Submitted</th><th>Status</th><th class="text-end">Actions</th></tr></thead><tbody>${rows.map(item => `<tr><td class="text-secondary">#${item.id}</td><td><strong>${Civic.esc(item.title)}</strong><small class="d-block text-secondary">${Civic.esc(item.category)}</small></td><td>${Civic.esc(item.address)}</td><td>${Civic.date(item.created_at)}</td><td>${Civic.badge(item.status)}</td><td class="text-end text-nowrap"><button class="icon-button" title="View details" data-view="${item.id}"><i class="bi bi-eye"></i></button><a class="icon-button" title="Edit report" href="/complaints/new?edit=${item.id}"><i class="bi bi-pencil"></i></a><button class="icon-button danger" title="Delete report" data-delete="${item.id}"><i class="bi bi-trash"></i></button></td></tr>`).join("")}</tbody></table>`;
  };
  const load = async () => { try { all = await Civic.api("/api/complaints"); render(); } catch (error) { Civic.alert("#list-alert", error.message); if (error.status === 401) window.location.assign("/login"); } };
  document.getElementById("status-filter").addEventListener("change", render);
  root.addEventListener("click", async event => {
    const view = event.target.closest("[data-view]");
    const remove = event.target.closest("[data-delete]");
    if (view) {
      const item = all.find(row => row.id === Number(view.dataset.view));
      if (!item) return;
      document.getElementById("details-body").innerHTML = `<dl class="detail-list"><dt>Title</dt><dd>${Civic.esc(item.title)}</dd><dt>Category</dt><dd>${Civic.esc(item.category)}</dd><dt>Description</dt><dd>${Civic.esc(item.description)}</dd><dt>Address</dt><dd>${Civic.esc(item.address)}</dd><dt>Submitted</dt><dd>${Civic.date(item.created_at)}</dd><dt>Status</dt><dd>${Civic.badge(item.status)}</dd><dt>Coordinates</dt><dd>${item.latitude == null ? "Not provided" : `${Civic.esc(item.latitude)}, ${Civic.esc(item.longitude)}`}</dd></dl>`;
      bootstrap.Modal.getOrCreateInstance(document.getElementById("details-modal")).show();
    }
    if (remove) {
      const item = all.find(row => row.id === Number(remove.dataset.delete));
      if (!item || !window.confirm(`Delete report “${item.title}”? This cannot be undone.`)) return;
      try { await Civic.api(`/api/complaints/${item.id}`, {method:"DELETE"}); Civic.toast("Report deleted."); await load(); }
      catch (error) { Civic.alert("#list-alert", error.message); }
    }
  });
  if (new URLSearchParams(location.search).has("submitted")) Civic.toast("Your report was submitted successfully.");
  load();
});
