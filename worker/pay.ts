import { ITEMS } from './plans';
/* Payments through PayU's own page: card and UPI details never come here. A plan changes only when PayU's answer
   carries a signature made with the salt, which only PayU and this server know. */
export interface PayEnv { DB: D1Database; PAYU_TEST_KEY?: string; PAYU_TEST_SALT?: string; PAYU_LIVE_KEY?: string; PAYU_LIVE_SALT?: string; /** `live` takes real money; anything else is PayU's test site. */ PAYU_MODE?: string }

/** The keys that go with the mode, so test keys never reach the real site and the other way round. */
const keys = (env: PayEnv) => { const live = env.PAYU_MODE === 'live'; return { key: live ? env.PAYU_LIVE_KEY : env.PAYU_TEST_KEY, salt: live ? env.PAYU_LIVE_SALT : env.PAYU_TEST_SALT, action: live ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment' }; };

const RANK: Record<string, number> = { free: 0, pass: 1, basic: 2, plus: 3, pro: 4 };
/** Rupees a day, to carry the time left on one plan over into a dearer one. */
const RATE: Record<string, number> = { pass: 15 / 7, basic: 30 / 30, plus: 129 / 30, pro: 299 / 30 };
const DAY = 24 * 3600 * 1000;

const sha512 = async (parts: string[]) => [...new Uint8Array(await crypto.subtle.digest('SHA-512', new TextEncoder().encode(parts.join('|'))))].map((b) => b.toString(16).padStart(2, '0')).join('');
const has = (env: PayEnv, uid: string) => env.DB.prepare('SELECT plan, paid_until FROM users WHERE uid = ?').bind(uid).first<{ plan: string; paid_until: number }>();

/** What the browser posts to PayU to pay for an item. */
export async function order(env: PayEnv, user: { uid: string; email: string }, item: unknown, phone: unknown, origin: string): Promise<{ status: number; body: object }> {
  const { key, salt, action } = keys(env);
  if (!key || !salt) return { status: 503, body: { error: 'payments-off' } };
  const what = typeof item === 'string' && Object.hasOwn(ITEMS, item) ? ITEMS[item] : undefined;
  if (!what || typeof phone !== 'string' || !/^\+?[0-9]{8,15}$/.test(phone)) return { status: 400, body: { error: 'form' } };
  const now = await has(env, user.uid);
  if (now && now.paid_until > Date.now() && RANK[now.plan] > RANK[what.plan]) return { status: 409, body: { error: 'lower' } };
  const txnid = `jx${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`, amount = what.rupees.toFixed(2);
  const firstname = user.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 50) || 'user';
  await env.DB.prepare('INSERT INTO payments (txnid, uid, item, rupees, created) VALUES (?, ?, ?, ?, ?)').bind(txnid, user.uid, item, what.rupees, Date.now()).run();
  const hash = await sha512([key, txnid, amount, item as string, firstname, user.email, '', '', '', '', '', '', '', '', '', '', salt]);
  return { status: 200, body: {
    action,
    fields: { key, txnid, amount, productinfo: item, firstname, email: user.email, phone, surl: `${origin}/api/pay/return`, furl: `${origin}/api/pay/return`, hash },
  } };
}

/**
 * PayU's answer, which comes through the payer's browser and again straight from PayU. True when the payment is good.
 * Nothing in it is believed until the signature fits, and it counts once however often it arrives.
 */
export async function answer(env: PayEnv, f: Record<string, string>): Promise<boolean> {
  const { key, salt } = keys(env);
  if (!key || !salt || f.key !== key) return false;
  const signed = [salt, f.status, '', '', '', '', '', f.udf5, f.udf4, f.udf3, f.udf2, f.udf1, f.email, f.firstname, f.productinfo, f.amount, f.txnid, f.key].map((x) => x ?? '');
  const charges = f.additionalCharges || f.additional_charges;
  if ((await sha512(charges ? [charges, ...signed] : signed)) !== f.hash) return false;
  const row = await env.DB.prepare('SELECT uid, item, rupees, status FROM payments WHERE txnid = ?').bind(f.txnid).first<{ uid: string; item: string; rupees: number; status: string }>();
  if (!row || Number(f.amount) !== row.rupees || f.productinfo !== row.item) return false;
  if (row.status === 'paid') return true;
  if (f.status !== 'success') { await env.DB.prepare("UPDATE payments SET status = 'failed' WHERE txnid = ? AND status != 'paid'").bind(f.txnid).run(); return false; }

  const what = ITEMS[row.item], was = await has(env, row.uid), now = Date.now();
  if (!was) return false;
  const left = Math.max(0, was.paid_until - now), active = left > 0 ? was.plan : 'free';
  // The dearer of the two plans holds, and the time of the other is carried into it at what it cost.
  const plan = RANK[active] > RANK[what.plan] ? active : what.plan;
  const until = now + (active === 'free' ? 0 : (left * RATE[active]) / RATE[plan]) + (what.days * DAY * (what.plan === plan ? 1 : RATE[what.plan] / RATE[plan]));
  // Both in one step, and only while the payment is not yet counted.
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET plan = ?1, paid_until = ?2 WHERE uid = ?3 AND EXISTS (SELECT 1 FROM payments WHERE txnid = ?4 AND status != 'paid')").bind(plan, Math.round(until), row.uid, f.txnid),
    env.DB.prepare("UPDATE payments SET status = 'paid', payu_id = ?, paid = ? WHERE txnid = ? AND status != 'paid'").bind(f.mihpayid ?? '', now, f.txnid),
  ]);
  return true;
}
