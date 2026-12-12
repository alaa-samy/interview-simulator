import assert from "node:assert/strict";
import { test } from "node:test";
import { hashGuestIdentifier } from "../src/modules/guest/guest.identifier.js";

test("guest identifier is a stable sha256 hex digest", () => {
  const first = hashGuestIdentifier("203.0.113.10");
  const second = hashGuestIdentifier("203.0.113.10");
  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("different ip addresses produce different identifiers", () => {
  assert.notEqual(hashGuestIdentifier("203.0.113.10"), hashGuestIdentifier("203.0.113.11"));
});
