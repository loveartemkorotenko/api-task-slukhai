import { buildApp } from "./app.js";

process.loadEnvFile();

const app = buildApp({
    login: process.env.LOGIN,
    password: process.env.PASSWORD,
    secret: process.env.JWT_SECRET,
    apiUrl: process.env.API_URL,
});

await app.listen({ port: 3000 });
console.log("Server is running on http://localhost:3000");