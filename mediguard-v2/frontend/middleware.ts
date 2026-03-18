import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always allow these — no auth check needed
  const publicPaths = ['/', '/login', '/signup'];
  if (publicPaths.includes(pathname)) {
    let response = NextResponse.next({ request: { headers: request.headers } });
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(n) { return request.cookies.get(n)?.value; },
          set(n, v, o) {
            request.cookies.set({ name: n, value: v, ...o });
            response = NextResponse.next({ request: { headers: request.headers } });
            response.cookies.set({ name: n, value: v, ...o });
          },
          remove(n, o) {
            request.cookies.set({ name: n, value: '', ...o });
            response = NextResponse.next({ request: { headers: request.headers } });
            response.cookies.set({ name: n, value: '', ...o });
          },
        },
      }
    );
    const { data: { session } } = await supabase.auth.getSession();
    // Already logged in — send to app
    if (session && (pathname === '/login' || pathname === '/signup')) {
      return NextResponse.redirect(new URL('/chat', request.url));
    }
    return response;
  }

  // All other routes require auth
  let response = NextResponse.next({ request: { headers: request.headers } });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(n) { return request.cookies.get(n)?.value; },
        set(n, v, o) {
          request.cookies.set({ name: n, value: v, ...o });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name: n, value: v, ...o });
        },
        remove(n, o) {
          request.cookies.set({ name: n, value: '', ...o });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name: n, value: '', ...o });
        },
      },
    }
  );
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/auth).*)'],
};