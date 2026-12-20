import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "h2n_admin";
const SESSION_DURATION = 8 * 60 * 60;

function getAdminConfig() {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET } = process.env;
  if (
    !ADMIN_USERNAME ||
    !ADMIN_PASSWORD ||
    !ADMIN_SESSION_SECRET ||
    ADMIN_SESSION_SECRET.length < 32
  ) {
    return null;
  }
  return {
    username: ADMIN_USERNAME,
    password: ADMIN_PASSWORD,
    key: createHmac("sha256", ADMIN_SESSION_SECRET)
      .update(ADMIN_PASSWORD)
      .digest(),
  };
}

function matches(value: string, expected: string) {
  const hash = (input: string) => createHash("sha256").update(input).digest();
  return timingSafeEqual(hash(value), hash(expected));
}

export function isAdminConfigured() {
  return getAdminConfig() !== null;
}

export async function startAdminSession(username: string, password: string) {
  const admin = getAdminConfig();
  if (!admin) return false;

  const usernameMatches = matches(username, admin.username);
  const passwordMatches = matches(password, admin.password);
  if (!usernameMatches || !passwordMatches) return false;

  const jwt = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.username)
    .setAudience("h2ntaxi-admin")
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_DURATION)
    .sign(admin.key);

  (await cookies()).set(COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION,
  });
  return true;
}

export async function hasAdminSession() {
  const admin = getAdminConfig();
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!admin || !token) return false;

  try {
    await jwtVerify(token, admin.key, {
      algorithms: ["HS256"],
      subject: admin.username,
      audience: "h2ntaxi-admin",
      requiredClaims: ["exp"],
    });
    return true;
  } catch {
    return false;
  }
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE_NAME);
}
