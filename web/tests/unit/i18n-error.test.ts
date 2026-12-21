import { test } from "node:test";
import assert from "node:assert/strict";
import { DICTS, type Key } from "../../lib/i18n-dict.ts";
import { ERROR_STRINGS } from "../../lib/i18n-error.ts";

test("the error page's own strings match the dictionary in both languages", () => {
  for (const lang of ["en", "hi"] as const) {
    for (const [k, v] of Object.entries(ERROR_STRINGS[lang])) assert.equal(v, DICTS[lang][k as Key], `${lang} ${k}`);
  }
});
