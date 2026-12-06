/* Global app state: session, cart (server for users, localStorage for guests), wishlist, config. */
import { api } from './api.js';

export const state = {
  user: null,
  config: { provinces: [], freeShippingOver: 5000, shippingFee: 250, lowStock: 5 },
  cart: { items: [], count: 0, subtotal: 0, discount: 0, shipping: 0, total: 0, coupon: null, coupon_error: null },
  wishlist: new Set(),
  coupon: sessionStorage.getItem('dukaan_coupon') || '',
};

const subs = new Set();
export const subscribe = (fn) => subs.add(fn);
const emit = () => subs.forEach((fn) => fn());

const GUEST_KEY = 'dukaan_cart';
const guest = {
  get() { try { return JSON.parse(localStorage.getItem(GUEST_KEY)) || []; } catch { return []; } },
  set(items) { try { localStorage.setItem(GUEST_KEY, JSON.stringify(items.map((i) => ({ product_id: i.product_id, qty: i.qty })))); } catch { /* storage unavailable */ } },
  clear() { try { localStorage.removeItem(GUEST_KEY); } catch { /* ignore */ } },
};

export async function init() {
  const [config, me] = await Promise.all([api('/config'), api('/auth/me')]);
  state.config = config;
  state.user = me.user;
  if (state.user) await loadWishlist();
  await refreshCart();
}

async function loadWishlist() {
  try { state.wishlist = new Set((await api('/me/wishlist')).ids); } catch { state.wishlist = new Set(); }
}

export async function refreshCart() {
  try {
    if (state.user) {
      state.cart = await api('/cart' + (state.coupon ? `?coupon=${encodeURIComponent(state.coupon)}` : ''));
    } else {
      state.cart = await api('/cart/preview', { method: 'POST', body: { items: guest.get(), coupon: state.coupon } });
      guest.set(state.cart.items); // persist quantities clamped to live stock
    }
  } catch { /* keep the last known cart */ }
  emit();
  return state.cart;
}

export async function addToCart(productId, qty = 1) {
  if (state.user) {
    await api('/cart', { method: 'POST', body: { product_id: productId, qty } });
    return refreshCart();
  }
  const items = guest.get();
  const found = items.find((i) => i.product_id === productId);
  const wanted = (found ? found.qty : 0) + qty;
  if (found) found.qty = wanted; else items.push({ product_id: productId, qty });
  guest.set(items);
  const cart = await refreshCart();
  const line = cart.items.find((i) => i.product_id === productId);
  if (!line) throw new Error('This product is out of stock');
  if (line.qty < wanted) throw new Error(`Only ${line.stock} in stock. We added the maximum to your cart.`);
  return cart;
}

export async function setQty(productId, qty) {
  if (state.user) { await api(`/cart/${productId}`, { method: 'PUT', body: { qty } }); return refreshCart(); }
  const items = guest.get().map((i) => (i.product_id === productId ? { ...i, qty } : i)).filter((i) => i.qty > 0);
  guest.set(items);
  return refreshCart();
}
export const removeItem = (productId) => setQty(productId, 0);

export function setCoupon(code) {
  state.coupon = (code || '').trim().toUpperCase();
  state.coupon ? sessionStorage.setItem('dukaan_coupon', state.coupon) : sessionStorage.removeItem('dukaan_coupon');
  return refreshCart();
}

/** Called after login/register: stores the user, merges the guest cart, loads the wishlist. */
export async function signedIn(user) {
  state.user = user;
  const items = guest.get();
  if (items.length) { try { await api('/cart/merge', { method: 'POST', body: { items } }); } catch { /* ignore */ } guest.clear(); }
  await loadWishlist();
  await refreshCart();
}

export async function signOut() {
  await api('/auth/logout', { method: 'POST' });
  state.user = null;
  state.wishlist = new Set();
  state.cart = { ...state.cart, items: [], count: 0, subtotal: 0, discount: 0, shipping: 0, total: 0 };
  await refreshCart();
}

export async function toggleWishlist(productId) {
  const on = state.wishlist.has(productId);
  await api(`/me/wishlist/${productId}`, { method: on ? 'DELETE' : 'POST' });
  on ? state.wishlist.delete(productId) : state.wishlist.add(productId);
  emit();
  return !on;
}

export const isAdmin = () => state.user?.role === 'admin';

export const emitChange = () => emit();
