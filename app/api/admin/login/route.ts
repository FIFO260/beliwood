import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminToken } from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const MAX_ATTEMPTS = 10;         // pokusov o prihlásenie za okno
const WINDOW_MS = 15 * 60 * 1000; // 15 minút

function safeEqual(a: string, b: string): boolean {
  try {
    const ab = Buffer.from(a, "utf8");
    const bb = Buffer.from(b, "utf8");
    if (ab.length !== bb.length) {
      timingSafeEqual(ab, ab); // keep timing consistent
      return false;
    }
    return timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`login:${ip}`, MAX_ATTEMPTS, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Príliš veľa pokusov. Skúste neskôr." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter) },
      }
    );
  }

  let body: { password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Neplatná požiadavka" }, { status: 400 });
  }

  const { password } = body;
  const expected = process.env.ADMIN_PASSWORD;

  if (
    typeof password !== "string" ||
    !expected ||
    !safeEqual(password, expected)
  ) {
    return NextResponse.json({ error: "Nesprávne heslo" }, { status: 401 });
  }

  const isProd = process.env.NODE_ENV === "production";
  const token = createAdminToken();
  if (!token) {
    return NextResponse.json({ error: "Chyba konfigurácie servera" }, { status: 500 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_token", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: isProd,
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_token", "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/",
  });
  return res;
}
