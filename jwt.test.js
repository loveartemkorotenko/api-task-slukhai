import { test } from "node:test";
import assert from "node:assert/strict";
import { createPayload, signToken, verifyToken, getTokenFromHeader } from "./jwt.js";

const SECRET = "test-secret";
const NOW = 1_800_000_000;
const token = signToken(createPayload("akym", NOW), SECRET);

test("valid token returns its payload", () => {
    assert.deepEqual(verifyToken(token, SECRET, NOW), {
        login: "akym",
        iat: NOW,
        exp: NOW + 900,
    });
});

test("token works one second before exp and fails at exp", () => {
    assert.notEqual(verifyToken(token, SECRET, NOW + 899), null);
    assert.equal(verifyToken(token, SECRET, NOW + 900), null);
});

test("token signed with another secret is rejected", () => {
    assert.equal(verifyToken(token, "other-secret", NOW), null);
});

test("malformed token is rejected", () => {
    assert.equal(verifyToken("abc", SECRET, NOW), null);
});

test("getTokenFromHeader accepts only the Bearer scheme", () => {
    assert.equal(getTokenFromHeader("Bearer abc.def.ghi"), "abc.def.ghi");
    assert.equal(getTokenFromHeader("Basic abc.def.ghi"), null);
    assert.equal(getTokenFromHeader(undefined), null);
});