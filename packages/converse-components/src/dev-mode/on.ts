/**
 * Development build: unknown components show a visible placeholder and a console warning.
 * Picked through the package's `#dev-mode` import under the `development` condition (Vite's
 * dev server, webpack in development mode); every other resolution gets `off.ts`.
 */
export const DEV_MODE: boolean = true;
