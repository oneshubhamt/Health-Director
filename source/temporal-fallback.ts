/**
 * Temporal for a browser that does not have it yet (owner, 7 Dec 2026): `temporal-polyfill`, ISO
 * calendar only, installed on the global object. `main.ts` imports this only where Temporal is missing,
 * so it is a chunk of its own that other browsers never fetch, and `install` itself leaves a native
 * Temporal alone. It is the only file that may import the package (`RUNTIME_DEPENDENCIES` in
 * `contracts/dependency-inventory.ts`).
 */

import { install } from 'temporal-polyfill/shim';

install();
