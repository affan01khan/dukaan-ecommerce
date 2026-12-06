import { api } from '../api.js';
import { html, render, $, $$, formData, setBusy, toast, confirmDialog, openModal } from '../ui.js';
import { state } from '../store.js';
import { renderNavSafe } from './_nav.js';

export default async function account({ view, query, title }) {
  title('My account');
  let tab = query.tab || 'profile';
  draw();

  function draw() {
    render(view, html`<div class="container"><div class="page-head"><h1>My account</h1></div>
      <div class="tabs" role="tablist">${[['profile', 'Profile'], ['password', 'Password'], ['addresses', 'Addresses']].map(([k, l]) => html`<button role="tab" class="${tab === k ? 'on' : ''}" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`)}</div>
      <div id="pane" style="max-width:640px"></div></div>`);
    $$('[data-tab]', view).forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
    ({ profile, password, addresses })[tab]($('#pane', view));
  }

  function profile(pane) {
    const u = state.user;
    render(pane, html`<form class="panel" id="pf" novalidate>
      <div class="field"><label for="n">Full name</label><input id="n" name="name" value="${u.name}" required></div>
      <div class="field"><label for="e">Email</label><input id="e" name="email" type="email" value="${u.email}" required></div>
      <div class="field"><label for="p">Phone</label><input id="p" name="phone" type="tel" value="${u.phone || ''}"></div>
      <p class="form-error" role="alert"></p><button class="btn">Save changes</button></form>`);
    $('#pf', pane).addEventListener('submit', async (e) => {
      e.preventDefault(); const b = e.submitter; setBusy(b, true, 'Saving…');
      try { state.user = (await api('/auth/profile', { method: 'PUT', body: formData(e.target) })).user; renderNavSafe(); toast('Profile updated'); }
      catch (err) { $('.form-error', pane).textContent = err.message; }
      setBusy(b, false);
    });
  }

  function password(pane) {
    render(pane, html`<form class="panel" id="pw" novalidate>
      <div class="field"><label for="c">Current password</label><input id="c" name="current_password" type="password" autocomplete="current-password" required></div>
      <div class="field"><label for="nw">New password</label><input id="nw" name="new_password" type="password" autocomplete="new-password" required><div class="hint">At least 8 characters with a letter and a number.</div></div>
      <p class="form-error" role="alert"></p><button class="btn">Change password</button></form>`);
    $('#pw', pane).addEventListener('submit', async (e) => {
      e.preventDefault(); const b = e.submitter; setBusy(b, true, 'Saving…');
      try { await api('/auth/password', { method: 'PUT', body: formData(e.target) }); e.target.reset(); toast('Password changed'); $('.form-error', pane).textContent = ''; }
      catch (err) { $('.form-error', pane).textContent = err.message; }
      setBusy(b, false);
    });
  }

  async function addresses(pane) {
    const { addresses } = await api('/me/addresses');
    render(pane, html`<div class="row spread" style="margin-bottom:1rem"><p class="muted" style="margin:0">Saved addresses are available at checkout.</p><button class="btn" id="add">Add address</button></div>
      <div class="stack">${addresses.length ? addresses.map((a) => html`<div class="addr ${a.is_default ? 'def' : ''}"><div class="row spread"><b>${a.label} ${a.is_default ? html`<span class="badge-s s-delivered">Default</span>` : ''}</b>
        <span><button class="btn ghost sm" data-edit="${a.id}">Edit</button><button class="btn ghost sm" data-del="${a.id}" style="color:var(--danger)">Delete</button></span></div>
        <p style="margin:.4rem 0 0">${a.full_name}, ${a.line1}, ${a.city}, ${a.province} ${a.postal_code}<br><span class="muted">${a.phone}</span></p></div>`) : html`<p class="muted">No saved addresses yet.</p>`}</div>`);
    $('#add', pane).addEventListener('click', () => form());
    $$('[data-edit]', pane).forEach((b) => b.addEventListener('click', () => form(addresses.find((a) => a.id === Number(b.dataset.edit)))));
    $$('[data-del]', pane).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDialog('Remove this address?', { confirmText: 'Delete', danger: true }))) return;
      await api(`/me/addresses/${b.dataset.del}`, { method: 'DELETE' }); toast('Address removed'); draw();
    }));

    function form(a = {}) {
      const m = openModal(a.id ? 'Edit address' : 'New address', html`<form id="af" novalidate>
        <div class="grid2"><div class="field"><label>Label</label><input name="label" value="${a.label || 'Home'}"></div><div class="field"><label>Full name</label><input name="full_name" value="${a.full_name || state.user.name}"></div></div>
        <div class="grid2"><div class="field"><label>Phone</label><input name="phone" type="tel" value="${a.phone || state.user.phone || ''}"></div><div class="field"><label>Postal code</label><input name="postal_code" value="${a.postal_code || ''}"></div></div>
        <div class="field"><label>Street address</label><input name="line1" value="${a.line1 || ''}"></div>
        <div class="grid2"><div class="field"><label>City</label><input name="city" value="${a.city || ''}"></div><div class="field"><label>Province</label><select name="province">${state.config.provinces.map((p) => html`<option ${a.province === p ? 'selected' : ''}>${p}</option>`)}</select></div></div>
        <div class="check"><input type="checkbox" id="def" name="is_default" ${a.is_default ? 'checked' : ''}><label for="def">Make this my default address</label></div>
        <p class="form-error" role="alert"></p><button class="btn">Save address</button></form>`);
      $('#af', m.el).addEventListener('submit', async (e) => {
        e.preventDefault(); const f = formData(e.target); f.is_default = !!f.is_default;
        try { await api(a.id ? `/me/addresses/${a.id}` : '/me/addresses', { method: a.id ? 'PUT' : 'POST', body: f }); m.close(); toast('Address saved'); draw(); }
        catch (err) { $('.form-error', m.el).textContent = err.message; }
      });
    }
  }
}
