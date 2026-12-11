import { NextRequest, NextResponse } from 'next/server';
import { legacyPath, squareParameters } from '@/lib/legacy-urls';

export function proxy(request: NextRequest) {
  const { pathname, hostname } = request.nextUrl;
  const destination = legacyPath(pathname);
  const onWww = hostname === 'www.chunkichip.com';
  const hasSquareParams = pathname.startsWith('/product/') &&
    squareParameters.some(key => request.nextUrl.searchParams.has(key));
  if (!destination && !onWww && !hasSquareParams) return NextResponse.next();

  const url = new URL(request.url);
  if (destination) {
    const [path, fragment] = destination.split('#');
    url.pathname = path;
    if (fragment) url.hash = fragment;
  }
  if (onWww) {
    url.hostname = 'chunkichip.com';
    url.protocol = 'https:';
    url.port = '';
  }
  if (destination || hasSquareParams) {
    for (const key of squareParameters) url.searchParams.delete(key);
    if (pathname.startsWith('/shop/')) {
      for (const key of ['page', 'limit', 'sort_by', 'sort_order']) url.searchParams.delete(key);
    }
  }
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ['/((?!api/|_next/|.*\\..*).*)'],
};
