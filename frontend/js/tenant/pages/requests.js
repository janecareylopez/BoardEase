// Tenant Maintenance / Complaint Request: submit form + previous requests.

let requestImage = null; // { name, dataUrl }

function requestCard(r) {
  return `
    <div class="card req">
      <span class="icon-chip lg">${icon('wrench', 20)}</span>
      <div class="body">
        <div class="top"><b>${esc(r.title)}</b>${badge(r.status)}</div>
        <small>${esc(r.category)} · Room ${esc(r.room)}</small>
        <small>Submitted ${fmtDate(r.submitted)}</small>
        ${r.note ? `<p class="status-note">${esc(r.note)}</p>` : ''}
        ${r.image ? `<img src="${r.image}" alt="Attached image">` : ''}
      </div>
    </div>`;
}

function loadRequests() {
  renderPage(async () => {
    const list = await TenantService.getRequests();
    return `
      ${pageHead('Maintenance Request', 'Report a room or facility concern.')}
      <form class="card card-pad mt" id="reqForm" novalidate>
        <p class="card-title" style="margin-bottom:14px">Submit a request</p>

        <label class="f-label" for="category">Category</label>
        <div class="control-wrap">
          <select class="control" id="category">
            <option value="" selected disabled>Select maintenance category</option>
            ${REQUEST_CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join('')}
          </select>
          ${icon('chevron', 18)}
        </div>

        <label class="f-label" for="title">Concern title</label>
        <input class="control" id="title" maxlength="80" placeholder="e.g. Leaking faucet" autocomplete="off">

        <label class="f-label" for="description">Description</label>
        <textarea class="control" id="description" maxlength="1000" placeholder="Describe the concern in detail..."></textarea>

        <p class="f-label">Supporting image (optional)</p>
        <input type="file" id="imageInput" accept="image/png,image/jpeg" hidden>
        <div id="imageBox"></div>

        <p class="f-error" id="formError" hidden></p>
        <button class="btn btn-primary actions" type="submit" id="submitBtn"><span>Submit request</span></button>
      </form>

      <div class="section-title"><h2>Previous requests</h2></div>
      ${list.length ? list.map(requestCard).join('') : '<div class="empty">No requests yet.</div>'}`;
  }, (el) => {
    const form = el.querySelector('#reqForm');
    const imageInput = el.querySelector('#imageInput');
    const imageBox = el.querySelector('#imageBox');
    const formError = el.querySelector('#formError');
    const btn = el.querySelector('#submitBtn');
    const showErr = (msg) => { formError.textContent = msg; formError.hidden = !msg; };

    function drawImage() {
      imageBox.innerHTML = requestImage
        ? `<div class="card upload-preview">
             <img src="${requestImage.dataUrl}" alt="Selected image">
             <span class="txt"><b>${esc(requestImage.name)}</b><small>Attached</small></span>
             <button type="button" id="removeImage">Remove</button>
           </div>`
        : `<label class="upload row" for="imageInput">${icon('image', 26, 1.7)}<b>Upload image</b></label>`;
      const remove = imageBox.querySelector('#removeImage');
      if (remove) remove.addEventListener('click', () => { requestImage = null; drawImage(); });
    }
    drawImage();

    imageInput.addEventListener('change', async () => {
      const file = imageInput.files[0];
      imageInput.value = '';
      if (!file) return;
      const problem = checkImageFile(file);
      if (problem) { showErr(problem); return; }
      try {
        requestImage = { name: file.name, dataUrl: await readImage(file, 700) };
        showErr('');
        drawImage();
      } catch (err) { showErr(err.message); }
    });

    form.querySelectorAll('.control').forEach((c) => c.addEventListener('input', () => { c.classList.remove('is-error'); showErr(''); }));
    form.querySelector('#category').addEventListener('change', (e) => e.target.classList.remove('is-error'));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const category = form.querySelector('#category');
      const title = form.querySelector('#title');
      const description = form.querySelector('#description');

      if (!category.value) { category.classList.add('is-error'); showErr('Please select a category.'); return; }
      if (title.value.trim().length < 3) { title.classList.add('is-error'); showErr('Please enter a short title for your concern.'); return; }
      if (description.value.trim().length < 10) { description.classList.add('is-error'); showErr('Please describe the concern (at least 10 characters).'); return; }

      setLoading(btn, true);
      try {
        await TenantService.submitRequest({
          category: category.value,
          title: title.value.trim(),
          description: description.value.trim(),
          imageName: requestImage ? requestImage.name : null,
          image: requestImage ? requestImage.dataUrl : null,
        });
        requestImage = null;
        showToast('Request submitted!', 'Your administrator will review it soon.');
        loadRequests();
      } catch (err) {
        showErr(err.message);
        setLoading(btn, false);
      }
    });
  });
}

loadRequests();
