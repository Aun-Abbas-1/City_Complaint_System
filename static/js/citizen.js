document.addEventListener("DOMContentLoaded", async () => {
  try {
    const [user, complaints] = await Promise.all([Civic.api("/api/me"), Civic.api("/api/complaints")]);
    document.getElementById("welcome-title").textContent = `Welcome back, ${user.full_name.split(" ")[0]}`;
    document.getElementById("stat-total").textContent = complaints.length;
    document.getElementById("stat-pending").textContent = complaints.filter(item => item.status === "Pending").length;
    document.getElementById("stat-progress").textContent = complaints.filter(item => item.status === "In Progress").length;
    document.getElementById("stat-resolved").textContent = complaints.filter(item => item.status === "Resolved").length;
    const root = document.getElementById("recent-complaints");
    if (!complaints.length) root.innerHTML = '<div class="empty-state"><i class="bi bi-inbox"></i><h3>No reports yet</h3><p>Your submitted issues will appear here.</p><a class="btn btn-teal" href="/complaints/new">Submit your first report</a></div>';
    else root.innerHTML = `<table class="table align-middle data-table mb-0"><thead><tr><th>Issue</th><th>Submitted</th><th>Status</th></tr></thead><tbody>${complaints.slice(0,5).map(item => `<tr><td><strong>${Civic.esc(item.title)}</strong><small class="d-block text-secondary">${Civic.esc(item.category)}</small></td><td>${Civic.date(item.created_at)}</td><td>${Civic.badge(item.status)}</td></tr>`).join("")}</tbody></table>`;
  } catch (error) { Civic.alert("#dashboard-error", error.message); if (error.status === 401) window.location.assign("/login"); }
});
