import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, SESSION_COOKIE_NAME } from "@interview-simulator/shared";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

const PROTECTED_SEGMENTS = ["dashboard"];

function getFirstSegment(pathname: string): string {
  return pathname.split("/")[1] ?? "";
}

function getSecondSegment(pathname: string): string {
  return pathname.split("/")[2] ?? "";
}

function getLocaleFromPath(pathname: string): string {
  const segment = getFirstSegment(pathname);
  return isLocale(segment) ? segment : DEFAULT_LOCALE;
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PROTECTED_SEGMENTS.includes(getSecondSegment(pathname)) && !request.cookies.get(SESSION_COOKIE_NAME)) {
    console.log('pathname', pathname);
    console.log("getSecondSegment(pathname)", getSecondSegment(pathname));
    const loginUrl = new URL(`/${getLocaleFromPath(pathname)}/login`, request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"]
};
