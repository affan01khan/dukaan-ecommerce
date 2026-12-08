const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
exports.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c]);
