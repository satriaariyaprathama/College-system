/**
 * Pure class-string splitter for tactile surfaces (`Card interactive` and
 * `TactileSurface`). Layout tokens that describe how *children* should be
 * arranged must live on the inner `.kh-tactile-layer`, while box / flex-item /
 * decoration tokens stay on the outer wrapper so the 3D tilt & spotlight
 * behave identically to a non-interactive `<Card>`.
 *
 * No `@/` imports, JSX, or browser APIs — safe to unit test under plain Node.
 */

/** Child-layout utilities that belong on the inner layer, optionally prefixed
 * with a responsive variant such as `sm:` / `md:` / `lg:` / `xl:` / `2xl:`. */
const LAYOUT_PREFIXES = [
  "items-",
  "justify-",
  "content-",
  "gap-",
  "space-y-",
  "space-x-",
] as const;

/** Whole-token layout utilities (no suffix matching). */
const LAYOUT_EXACT = new Set(["flex", "inline-flex", "grid", "text-center"]);

/** `flex-*` container variants that describe child layout. Flex-item utilities
 * such as `flex-1` / `flex-none` must NOT match (they stay on the wrapper). */
const FLEX_CONTAINER_VARIANTS = new Set([
  "flex-col",
  "flex-col-reverse",
  "flex-row",
  "flex-row-reverse",
  "flex-wrap",
  "flex-wrap-reverse",
  "flex-nowrap",
]);

const RESPONSIVE_PREFIX = /^(sm|md|lg|xl|2xl):/;

export function splitTactileClasses(className: string): {
  outerClassName: string;
  innerClassName: string;
} {
  const outer: string[] = [];
  const inner: string[] = [];

  for (const token of className.split(/\s+/)) {
    if (!token) continue;
    const bare = RESPONSIVE_PREFIX.test(token) ? token.slice(token.indexOf(":") + 1) : token;

    const isLayout =
      LAYOUT_EXACT.has(bare) ||
      FLEX_CONTAINER_VARIANTS.has(bare) ||
      LAYOUT_PREFIXES.some((prefix) => bare.startsWith(prefix));

    if (isLayout) {
      inner.push(token);
    } else {
      outer.push(token);
    }
  }

  return { outerClassName: outer.join(" "), innerClassName: inner.join(" ") };
}
