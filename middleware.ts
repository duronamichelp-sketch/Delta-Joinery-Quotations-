import {NextRequest,NextResponse} from 'next/server';
export function middleware(req:NextRequest){
 const path=req.nextUrl.pathname;
 if(path==='/'||path==='/tools'||path==='/tools/quick-drawings'||path.startsWith('/tools/quick-drawings/')||path==='/tools/cutting-list'||/^\/piece\/[0-9a-f-]{36}\/[A-Z]+[0-9]+\/?$/i.test(path)||path.startsWith('/_next/')||/\.[a-z0-9]{2,8}$/i.test(path))return NextResponse.next();
 return NextResponse.redirect(new URL('/',req.url));
}
export const config={matcher:['/((?!_next/static|_next/image).*)']};
