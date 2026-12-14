import jwt from "jsonwebtoken";

export const TOKEN_LIFETIME = 15 * 60;

export function createPayload(login, nowInSeconds) {
    return { login, iat: nowInSeconds, exp: nowInSeconds + TOKEN_LIFETIME };
}

export function signToken(payload, secret) {
    return jwt.sign(payload, secret, { algorithm: "HS256" });
}

export function verifyToken(token, secret, nowInSeconds) {
    try {
        return jwt.verify(token, secret, {
            algorithms: ["HS256"],
            clockTimestamp: nowInSeconds,
        });
    } catch {
        return null;
    }
}

export function getTokenFromHeader(header) {
    if (!header || !header.startsWith("Bearer ")) {
        return null;
    }
    return header.slice("Bearer ".length);
}