import type { Page } from '@playwright/test';

/* Sign-in against a stand-in for Google's servers: no account is made and no mail is sent. */
export const MAIL = 'someone@example.com';
const url = (s: string) => Buffer.from(s).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const token = () => [{ alg: 'none' }, { sub: 'u1', user_id: 'u1', email: MAIL, iat: now(), auth_time: now(), exp: now() + 3600, firebase: { sign_in_provider: 'password' } }].map((o) => url(JSON.stringify(o))).join('.') + '.x';
export const PHOTO = 'https://lh3.googleusercontent.com/a/face';
export const LINK = '/?apiKey=k&oobCode=abc&mode=signIn&lang=en';

/** Answers for Google, and keeps what was asked. */
export async function google(page: Page, { spent = false } = {}) {
  const asked: { call: string; body: Record<string, unknown> }[] = [];
  await page.route(PHOTO, (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>' }));
  await page.route(/^https:\/\/(identitytoolkit|securetoken)\.googleapis\.com\//, async (route) => {
    const call = new URL(route.request().url()).pathname.split(/[/:]/).pop()!, body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    asked.push({ call, body });
    const answer = (json: unknown, status = 200) => route.fulfill({ status, json, headers: { 'access-control-allow-origin': '*' } });
    if (call === 'sendOobCode') return answer({ email: body.email });
    if (call === 'signInWithEmailLink') return spent ? answer({ error: { code: 400, message: 'INVALID_OOB_CODE' } }, 400) : answer({ idToken: token(), refreshToken: 'r', expiresIn: '3600', localId: 'u1', email: MAIL });
    if (call === 'lookup') return answer({ users: [{ localId: 'u1', email: MAIL, emailVerified: true, providerUserInfo: [], photoUrl: PHOTO, createdAt: '0', lastLoginAt: '0' }] });
    return answer({});
  });
  return asked;
}
