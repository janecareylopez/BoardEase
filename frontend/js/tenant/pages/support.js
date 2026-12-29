// Tenant Support

renderPage(async () => {
  const admin = await TenantService.getAdminContact();
  return `
    ${pageHead('Support', "Need help? We're here to assist.")}
    <section class="card card-pad mt">
      <div style="display:flex;gap:12px;align-items:center">
        <span class="icon-chip lg">${icon('help', 21)}</span>
        <b style="font-size:16.5px;color:var(--maroon)">Need Help? We're Here to Assist.</b>
      </div>
      <p style="font-size:14px;color:var(--body-text);line-height:1.6;margin-top:12px">Having trouble using BoardEase? For questions about your account, bills, payments, or rental agreement, please contact the boarding house Administrator/Owner. To report a concern about your room or the boarding house facilities, submit a complaint or maintenance request through the Requests section and monitor its status in your account.</p>
    </section>

    <div class="section-title"><h2>Contact the Administrator/Owner</h2></div>
    <div class="stack">
      <a class="link-row" href="tel:${esc(admin.phone.replace(/\s/g, ''))}"><span class="icon-chip">${icon('phone', 18)}</span><span class="txt">Call<small>${esc(admin.phone)}</small></span><span class="chev">${icon('chevron', 18)}</span></a>
      <a class="link-row" href="mailto:${esc(admin.email)}"><span class="icon-chip">${icon('mail', 18)}</span><span class="txt">Email<small>${esc(admin.email)}</small></span><span class="chev">${icon('chevron', 18)}</span></a>
    </div>

    <div class="section-title"><h2>Room or facility concern</h2></div>
    <a class="link-row" href="requests.html"><span class="icon-chip">${icon('wrench', 18)}</span><span class="txt">Submit a request<small>Track it in My Requests</small></span><span class="chev">${icon('chevron', 18)}</span></a>`;
});
