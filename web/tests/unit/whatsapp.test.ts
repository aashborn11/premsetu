import { test } from "node:test";
import assert from "node:assert/strict";
import { whatsappLink } from "../../lib/fields.ts";

test("whatsappLink: +91 numbers keep their country code, digits only", () => {
  assert.equal(whatsappLink("+919876500011", "Hi"), "https://wa.me/919876500011?text=Hi");
});

test("whatsappLink: a bare 10-digit Indian number gets 91", () => {
  assert.equal(whatsappLink("98765 00011", "Hi"), "https://wa.me/919876500011?text=Hi");
});

test("whatsappLink: the message is URL-encoded (Hindi, spaces, ?)", () => {
  const url = whatsappLink("+919876500011", "नमस्ते Aditi, बात करें?");
  assert.ok(url.startsWith("https://wa.me/919876500011?text="));
  assert.equal(decodeURIComponent(url.split("?text=")[1]), "नमस्ते Aditi, बात करें?");
  assert.ok(!url.split("?text=")[1].includes(" ") && !url.split("?text=")[1].includes("?"));
});
