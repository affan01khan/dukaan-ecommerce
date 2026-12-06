try { var t = localStorage.getItem('dukaan_theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* storage unavailable */ }
