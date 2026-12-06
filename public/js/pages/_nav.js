/* lets pages ask the header to refresh without importing app.js (avoids a circular import) */
import { emitChange } from '../store.js';
export const renderNavSafe = emitChange;
