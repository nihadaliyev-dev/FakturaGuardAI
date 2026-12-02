/**
 * Resolves the `@/*` TypeScript path alias at runtime for compiled tests.
 *
 * `tsc` type-checks `@/...` imports but does not rewrite them in its JS output,
 * so the emitted CommonJS under .test-build/ would fail to resolve them. This
 * hook maps `@/x` to `.test-build/src/x`. Loaded via `node --require`.
 *
 * Test-only: the Next.js build resolves the alias through its own bundler.
 */
const path = require("path");
const Module = require("module");

const SRC_ROOT = path.join(__dirname, "..", ".test-build", "src");
const originalResolve = Module._resolveFilename;

Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith("@/")) {
    return originalResolve.call(this, path.join(SRC_ROOT, request.slice(2)), ...rest);
  }
  return originalResolve.call(this, request, ...rest);
};
