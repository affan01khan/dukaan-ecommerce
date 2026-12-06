const { HttpError } = require('./errors');
const bad = (msg) => new HttpError(422, msg);

exports.str = (v, label, { min = 1, max = 255, optional = false } = {}) => {
  if (v === undefined || v === null || String(v).trim() === '') {
    if (optional) return '';
    throw bad(`${label} is required`);
  }
  const s = String(v).trim();
  if (s.length < min) throw bad(`${label} must be at least ${min} characters`);
  if (s.length > max) throw bad(`${label} must be at most ${max} characters`);
  return s;
};

exports.email = (v) => {
  const s = exports.str(v, 'Email', { max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw bad('Enter a valid email address');
  return s;
};

exports.password = (v) => {
  const s = String(v ?? '');
  if (s.length < 8) throw bad('Password must be at least 8 characters');
  if (s.length > 100) throw bad('Password is too long');
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) throw bad('Password must contain a letter and a number');
  return s;
};

exports.phone = (v, { optional = false } = {}) => {
  const s = exports.str(v, 'Phone', { optional, max: 20 });
  if (s && !/^\+?[\d\s-]{7,18}$/.test(s)) throw bad('Enter a valid phone number');
  return s;
};

exports.int = (v, label, { min = -Infinity, max = Infinity } = {}) => {
  const n = Number(v);
  if (v === '' || v === null || v === undefined || !Number.isInteger(n)) throw bad(`${label} must be a whole number`);
  if (n < min) throw bad(`${label} must be at least ${min}`);
  if (n > max) throw bad(`${label} must be at most ${max}`);
  return n;
};

exports.oneOf = (v, label, list) => {
  if (!list.includes(v)) throw bad(`${label} must be one of: ${list.join(', ')}`);
  return v;
};

exports.bool = (v) => (v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0);

exports.slugify = (s) =>
  String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 80) || 'item';

exports.likeEscape = (s) => String(s).replace(/[\\%_]/g, (m) => '\\' + m);
