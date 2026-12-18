import { test } from "node:test";
import assert from "node:assert/strict";
import { themeAttr, themeFromCookie } from "../../lib/theme.ts";
import { headerOutOfSync } from "../../lib/auth-sync.ts";

test("light is the default when the person never chose a theme", () => {
  assert.equal(themeFromCookie(undefined), "light");
  assert.equal(themeFromCookie(""), "light");
  assert.equal(themeFromCookie("nonsense"), "light");
  // Light is always written on <html>, so a dark phone setting cannot flip it.
  assert.equal(themeAttr(themeFromCookie(undefined)), "light");
});

test("the person's own choice is kept", () => {
  assert.equal(themeFromCookie("dark"), "dark");
  assert.equal(themeAttr("dark"), "dark");
  assert.equal(themeFromCookie("light"), "light");
  // Auto (account page) leaves <html> without data-theme, so CSS follows the system.
  assert.equal(themeFromCookie("auto"), "auto");
  assert.equal(themeAttr("auto"), undefined);
});

test("a signed-in header over a signed-out page is out of sync, and the other way round", () => {
  assert.equal(headerOutOfSync("1", false), true);
  assert.equal(headerOutOfSync("0", true), true);
  assert.equal(headerOutOfSync("1", true), false);
  assert.equal(headerOutOfSync("0", false), false);
  assert.equal(headerOutOfSync(null, false), false);
  assert.equal(headerOutOfSync(undefined, true), false);
});
