document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("login-form");
  if (loginForm) loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = loginForm.querySelector("button[type=submit]");
    const email = loginForm.email.value.trim();
    const password = loginForm.password.value;
    if (!loginForm.reportValidity()) return;
    Civic.setBusy(button, true);
    try {
      await Civic.api("/api/login", {method:"POST", body:JSON.stringify({email, password})});
      window.location.assign("/dashboard");
    } catch (error) { Civic.alert("#form-alert", error.message); }
    finally { Civic.setBusy(button, false); }
  });

  const registerForm = document.getElementById("register-form");
  if (registerForm) registerForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = registerForm.querySelector("button[type=submit]");
    const full_name = registerForm.full_name.value.trim();
    const email = registerForm.email.value.trim();
    const password = registerForm.password.value;
    const confirmation = registerForm.confirm_password.value;
    if (!registerForm.reportValidity()) return;
    if (password.length < 8) return Civic.alert("#form-alert", "Password must be at least 8 characters.");
    if (password !== confirmation) return Civic.alert("#form-alert", "The passwords do not match.");
    Civic.setBusy(button, true);
    try {
      await Civic.api("/api/register", {method:"POST", body:JSON.stringify({full_name, email, password})});
      window.location.assign("/login?registered=1");
    } catch (error) { Civic.alert("#form-alert", error.message); }
    finally { Civic.setBusy(button, false); }
  });
  if (new URLSearchParams(window.location.search).has("registered")) Civic.alert("#form-alert", "Your account was created. Sign in to continue.", "success");
});
