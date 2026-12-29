// =====================================================
// BoardEase – Log Out page
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("cancelLogout").addEventListener("click", () => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && !document.referrer.includes("logout")) history.back();
    else location.href = "dashboard.html";
  });
  document.getElementById("confirmLogout").addEventListener("click", () => {
    Session.clear();
    location.replace("login.html");
  });
});
