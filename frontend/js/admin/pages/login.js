// =====================================================
// BoardEase – Login page
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  renderIcons();

  const role = new URLSearchParams(location.search).get("role") || "admin";
  // Tenants log in through the tenant app (frontend/tenant/)
  if (role === "tenant") { location.replace("../tenant/login.html"); return; }

  // Remembered username
  const saved = localStorage.getItem("be_remember");
  if (saved) {
    document.getElementById("username").value = saved;
    document.getElementById("remember").checked = true;
  }

  // Show / hide password
  const pass = document.getElementById("password");
  const toggle = document.getElementById("togglePass");
  toggle.addEventListener("click", () => {
    const show = pass.type === "password";
    pass.type = show ? "text" : "password";
    toggle.innerHTML = icon(show ? "eyeOff" : "eye");
    toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  document.getElementById("forgotLink").addEventListener("click", (e) => {
    e.preventDefault();
    showToast("Please contact the boarding house Administrator/Owner to reset your password.");
  });

  // Submit
  const form = document.getElementById("loginForm");
  const errorBox = document.getElementById("loginError");
  const btn = document.getElementById("loginBtn");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.classList.add("hidden");

    const username = form.username.value.trim();
    const password = form.password.value;

    if (!username || !password) {
      errorBox.textContent = "Enter your username and password.";
      errorBox.classList.remove("hidden");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Logging in…";

    try {
      const { token, user } = await API.login(username, password);
      Session.save(token, user);

      if (document.getElementById("remember").checked) localStorage.setItem("be_remember", username);
      else localStorage.removeItem("be_remember");

      // Role-based redirect: tenants continue in the tenant app
      if (user.role === "admin") {
        location.href = "dashboard.html";
      } else {
        Session.clear();
        location.href = "../tenant/login.html";
      }
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.remove("hidden");
      btn.disabled = false;
      btn.textContent = "Log in";
    }
  });
});
