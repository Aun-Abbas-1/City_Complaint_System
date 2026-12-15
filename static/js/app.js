/* Shared utilities for the same-origin Flask session API. */
(() => {
  const statuses = ["Pending", "In Progress", "Resolved", "Rejected"];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const api = async (path, options = {}) => {
    const response = await fetch(path, { credentials: "include", ...options, headers: { ...(options.body ? {"Content-Type":"application/json"} : {}), ...(options.headers || {}) } });
    let data = null;
    try { data = await response.json(); } catch (_) { /* An empty response is valid for some endpoints. */ }
    if (!response.ok) {
      const error = new Error(data?.error || data?.message || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  };
  const date = value => {
    if (!value) return "—";
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? esc(value) : new Intl.DateTimeFormat(undefined, {dateStyle:"medium"}).format(parsed);
  };
  const badge = status => `<span class="status-badge status-${String(status || "pending").toLowerCase().replaceAll(" ", "-")}">${esc(status || "Unknown")}</span>`;
  const alert = (target, message, type = "danger") => {
    const node = typeof target === "string" ? document.querySelector(target) : target;
    if (node) node.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${esc(message)}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button></div>`;
  };
  const toast = (message, type = "success") => {
    const container = document.getElementById("toast-container");
    if (!container || !window.bootstrap) return;
    const item = document.createElement("div");
    item.className = `toast align-items-center text-bg-${type} border-0`;
    item.setAttribute("role", "status");
    item.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
    container.append(item);
    const instance = new bootstrap.Toast(item, {delay:3500});
    item.addEventListener("hidden.bs.toast", () => item.remove());
    instance.show();
  };
  const setBusy = (button, busy) => {
    if (!button) return;
    button.disabled = busy;
    button.querySelector(".button-label")?.classList.toggle("d-none", busy);
    button.querySelector(".spinner-border")?.classList.toggle("d-none", !busy);
  };
  const renderNav = async () => {
    const links = document.getElementById("nav-links");
    if (!links) return;
    try {
      const user = await api("/api/me");
      const dashboard = user.role === "admin" ? "/admin" : "/citizen/dashboard";
      links.innerHTML = `<a class="nav-link" href="${dashboard}">Dashboard</a>${user.role === "citizen" ? '<a class="nav-link" href="/complaints">My reports</a><a class="nav-link" href="/map">Issue map</a>' : '<a class="nav-link" href="/map">Issue map</a>'}<span class="nav-user"><i class="bi bi-person-circle me-1"></i>${esc(user.full_name)}</span><button class="btn btn-sm btn-outline-light" id="logout-button">Sign out</button>`;
      document.getElementById("logout-button")?.addEventListener("click", async () => {
        try { await api("/api/logout", {method:"POST"}); window.location.assign("/"); }
        catch (error) { toast(error.message, "danger"); }
      });
    } catch (_) { /* Public pages retain their public navigation. */ }
  };
  document.addEventListener("DOMContentLoaded", () => {
    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();
    renderNav();
  });
  window.Civic = {api, esc, date, badge, alert, toast, setBusy, statuses};
})();
