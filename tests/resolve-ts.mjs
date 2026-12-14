/**
 * Node's native type-stripping runs `.ts` files as ESM, which requires explicit
 * file extensions. Application code uses extensionless relative imports (e.g.
 * `./gpa` inside `src/lib/simulator.ts`), so tests register a resolve hook that
 * retries relative specifiers with a `.ts` suffix.
 */
import { registerHooks } from "node:module";

const HAS_EXTENSION = /\.[cm]?[jt]sx?$/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !HAS_EXTENSION.test(specifier)
    ) {
      try {
        return nextResolve(`${specifier}.ts`, context);
      } catch {
        // Fall through to the default resolution when no `.ts` file exists.
      }
    }
    return nextResolve(specifier, context);
  },
});
