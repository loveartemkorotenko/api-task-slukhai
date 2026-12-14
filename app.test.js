import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "./app.js";
import { createPayload, signToken } from "./jwt.js";

const config = {
    login: "test",
    password: "1234",
    secret: "test-secret",
    apiUrl: "http://fake-api/api",
};

const now = Math.floor(Date.now() / 1000);
const token = signToken(createPayload("test", now), config.secret);
const headers = { authorization: "Bearer " + token };

// t.mock puts the original fetch back after each test

test("gateway returns data from the external API", async (t) => {
    const fakeData = { data: [{ id: 1, name: "Phone" }] };
    const fakeFetch = t.mock.method(globalThis, "fetch", async () => {
        return Response.json(fakeData);
    });

    const app = buildApp(config);
    const response = await app.inject({ url: "/api/products?page=2&limit=10", headers });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), fakeData);
    assert.equal(
        fakeFetch.mock.calls[0].arguments[0],
        "http://fake-api/api/products?page=2&limit=10",
    );
});

test("without a token returns 401 and does not call the external API", async (t) => {
    const fakeFetch = t.mock.method(globalThis, "fetch", async () => {
        return Response.json({});
    });

    const app = buildApp(config);
    const response = await app.inject({ url: "/api/products" });

    assert.equal(response.statusCode, 401);
    assert.equal(fakeFetch.mock.callCount(), 0);
});

test("returns 502 when the external API is down", async (t) => {
    t.mock.method(globalThis, "fetch", async () => {
        throw new Error("No connection");
    });

    const app = buildApp(config);
    const response = await app.inject({ url: "/api/products", headers });

    assert.equal(response.statusCode, 502);
});

test("returns 502 when the external API answers with an error", async (t) => {
    t.mock.method(globalThis, "fetch", async () => {
        return new Response("error", { status: 500 });
    });

    const app = buildApp(config);
    const response = await app.inject({ url: "/api/products", headers });

    assert.equal(response.statusCode, 502);
});