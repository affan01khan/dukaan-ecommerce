import { api } from '../api.js';
import { html, render, $, formData, setBusy, toast } from '../ui.js';
import { signedIn } from '../store.js';
import { go } from '../app.js';

export default async function auth({ view, path, query, title }) {
  const reg = path === '/register';
  title(reg ? 'Create account' : 'Sign in');
  const next = query.next && query.next.startsWith('/') ? query.next : '/';
  const link = (p) => `#${p}${query.next ? '?next=' + encodeURIComponent(query.next) : ''}`;
  render(view, html`<div class="container"><div class="auth panel">
    <h1 style="font-size:1.8rem">${reg ? 'Create your account' : 'Welcome back'}</h1>
    <p class="muted">${reg ? 'Save addresses, track orders and keep a wishlist.' : 'Sign in to check out and track your orders.'}</p>
    <form id="f" novalidate>
      ${reg ? html`<div class="field"><label for="n">Full name</label><input id="n" name="name" autocomplete="name" required></div>` : ''}
      <div class="field"><label for="e">Email</label><input id="e" name="email" type="email" autocomplete="email" required></div>
      ${reg ? html`<div class="field"><label for="p">Phone <span class="muted">(optional)</span></label><input id="p" name="phone" type="tel" autocomplete="tel" placeholder="03XX-XXXXXXX"></div>` : ''}
      <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required>${reg ? html`<div class="hint">At least 8 characters with a letter and a number.</div>` : ''}</div>
      <p class="form-error" role="alert"></p>
      <button class="btn lg block">${reg ? 'Create account' : 'Sign in'}</button>
    </form>
    <p class="center" style="margin:1.25rem 0 0">${reg ? html`Already have an account? <a href="${link('/login')}">Sign in</a>` : html`New here? <a href="${link('/register')}">Create an account</a>`}</p>
    ${reg ? '' : html`<p class="muted center" style="font-size:.82rem;margin-top:1rem">Demo logins: customer@dukaan.pk / Customer@123 · admin@dukaan.pk / Admin@123</p>`}
  </div></div>`);
  $('#e', view).focus();
  $('#f', view).addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter; setBusy(btn, true, 'Please wait…');
    try {
      const { user } = await api(reg ? '/auth/register' : '/auth/login', { method: 'POST', body: formData(e.target) });
      await signedIn(user);
      toast(reg ? `Welcome to Dukaan, ${user.name.split(' ')[0]}` : `Signed in as ${user.name}`);
      go(next);
    } catch (err) { $('.form-error', view).textContent = err.message; setBusy(btn, false); }
  });
}
