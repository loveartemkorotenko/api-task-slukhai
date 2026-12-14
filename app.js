import path from "node:path";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { createPayload, signToken, verifyToken, getTokenFromHeader } from "./jwt.js";

function getNow() {
    return Math.floor(Date.now() / 1000);
}

export function buildApp(config) {
    const app = Fastify();

    // everything in public/ is open for everyone
    app.register(fastifyStatic, {
        root: path.join(import.meta.dirname, "public"),
    });

    app.post("/auth", async (request, reply) => {
        const body = request.body || {};

        if (body.login !== config.login || body.password !== config.password) {
            return reply.code(401).send({ error: "Wrong login or password" });
        }

        const payload = createPayload(body.login, getNow());
        const token = signToken(payload, config.secret);
        return { token: token };
    });

    // all routes inside this function start with /api and need a token
    async function apiRoutes(api) {
        api.addHook("onRequest", async (request, reply) => {
            const token = getTokenFromHeader(request.headers.authorization);
            const user = verifyToken(token, config.secret, getNow());

            if (user === null) {
                return reply.code(401).send({ error: "Token is missing or invalid" });
            }
        });

        api.get("/products", async (request, reply) => {
            const params = new URLSearchParams();
            if (request.query.page) params.set("page", request.query.page);
            if (request.query.limit) params.set("limit", request.query.limit);
            if (request.query.search) params.set("search", request.query.search);

            try {
                const response = await fetch(config.apiUrl + "/products?" + params);
                if (!response.ok) {
                    return reply.code(502).send({ error: "External API error" });
                }
                const data = await response.json();
                return data;
            } catch (error) {
                return reply.code(502).send({ error: "External API is unavailable" });
            }
        });
    }

    app.register(apiRoutes, { prefix: "/api" });

    return app;
}