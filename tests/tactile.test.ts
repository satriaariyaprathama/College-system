import test from "node:test";
import assert from "node:assert/strict";

import { splitTactileClasses } from "../src/lib/tactile.ts";

test("CalendarDpaTab: child layout moves to inner, box/padding stays outer", () => {
  const { outerClassName, innerClassName } = splitTactileClasses(
    "flex items-start justify-between gap-3 !p-3.5",
  );

  assert.equal(outerClassName, "!p-3.5");
  assert.equal(innerClassName, "flex items-start justify-between gap-3");
});

test("PortfolioShowcaseTab: column layout stays inner, h-full stays outer", () => {
  const { outerClassName, innerClassName } = splitTactileClasses(
    "flex flex-col justify-between h-full",
  );

  assert.equal(outerClassName, "h-full");
  assert.equal(innerClassName, "flex flex-col justify-between");
});

test("Dashboard: flex-1 does NOT migrate to the inner layer", () => {
  const { outerClassName, innerClassName } = splitTactileClasses(
    "col-span-2 flex-1 flex flex-col space-y-3",
  );

  assert.equal(outerClassName, "col-span-2 flex-1");
  assert.equal(innerClassName, "flex flex-col space-y-3");
});

test("responsive variants (sm:/md:/lg:) of layout utilities stay inner", () => {
  const { outerClassName, innerClassName } = splitTactileClasses(
    "sm:items-center md:justify-between sm:flex-row sm:gap-4 min-w-0",
  );

  assert.equal(outerClassName, "min-w-0");
  assert.equal(innerClassName, "sm:items-center md:justify-between sm:flex-row sm:gap-4");
});

test("border, background, and decoration tokens always stay outer", () => {
  const { outerClassName, innerClassName } = splitTactileClasses(
    "rounded-xl border border-slate-800/90 bg-[#0F172A] text-center transition hover:border-blue-400 overflow-hidden cursor-pointer",
  );

  assert.equal(
    outerClassName,
    "rounded-xl border border-slate-800/90 bg-[#0F172A] transition hover:border-blue-400 overflow-hidden cursor-pointer",
  );
  assert.equal(innerClassName, "text-center");
});

test("an empty className yields empty outputs", () => {
  assert.deepEqual(splitTactileClasses(""), {
    outerClassName: "",
    innerClassName: "",
  });
});
