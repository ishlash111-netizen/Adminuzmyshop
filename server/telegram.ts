import crypto from 'node:crypto';
import {
  getAdminLabel,
  getSessionSecret,
  getTelegramBotToken,
  getWebAppUrl,
  isAllowedAdminId,
} from './config.ts';
import { fetchBackendOrders, fetchBackendProducts } from './backendProxy.ts';

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

export interface AdminSessionPayload {
  id: number;
  name: string;
  username: string;
  label: string;
  iat: number;
  exp: number;
}

export interface TelegramAuthResult {
  ok: boolean;
  status: number;
  error?: string;
  user?: TelegramUser;
  token?: string;
  session?: AdminSessionPayload;
}

const SESSION_TTL_SECONDS = 12 * 60 * 60;
const INIT_DATA_MAX_AGE_SECONDS = 24 * 60 * 60;

export function verifyTelegramInitData(initData: string): TelegramAuthResult {
  const botToken = getTelegramBotToken();
  if (!botToken) {
    return {
      ok: false,
      status: 503,
      error: 'Serverda TELEGRAM_BOT_TOKEN sozlanmagan',
    };
  }

  if (!initData || typeof initData !== 'string') {
    return {
      ok: false,
      status: 401,
      error: 'Telegram Mini App ma’lumotlari topilmadi',
    };
  }

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) {
    return {
      ok: false,
      status: 401,
      error: 'Telegram imzosi yaroqsiz',
    };
  }

  const authDate = Number(params.get('auth_date') || '0');
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate <= 0 || nowSec - authDate > INIT_DATA_MAX_AGE_SECONDS) {
    return {
      ok: false,
      status: 401,
      error: 'Telegram sessiyasi eskirgan. Mini ilovani qayta oching.',
    };
  }

  const pairs: string[] = [];
  params.forEach((value, key) => {
    if (key !== 'hash') {
      pairs.push(`${key}=${value}`);
    }
  });
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expectedHashHex = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const providedBuf = Buffer.from(hash, 'hex');
  const expectedBuf = Buffer.from(expectedHashHex, 'hex');
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return {
      ok: false,
      status: 401,
      error: 'Telegram kriptografik tekshiruvi muvaffaqiyatsiz tugadi',
    };
  }

  const userRaw = params.get('user');
  if (!userRaw) {
    return {
      ok: false,
      status: 401,
      error: 'Telegram foydalanuvchi ma’lumoti topilmadi',
    };
  }

  let user: TelegramUser;
  try {
    user = JSON.parse(userRaw) as TelegramUser;
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Telegram foydalanuvchi JSON formati noto‘g‘ri',
    };
  }

  if (!user || typeof user.id !== 'number' || !isAllowedAdminId(user.id)) {
    return {
      ok: false,
      status: 403,
      user,
      error: 'Kirish taqiqlangan: faqat Afzalbek va Ozodbek Telegram hisoblari ruxsat etilgan',
    };
  }

  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || getAdminLabel(user.id);
  const now = Math.floor(Date.now() / 1000);
  const session: AdminSessionPayload = {
    id: user.id,
    name: fullName,
    username: user.username || '',
    label: getAdminLabel(user.id),
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const token = signAdminSession(session);
  return { ok: true, status: 200, user, token, session };
}

export function signAdminSession(payload: AdminSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSession(token: string): AdminSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed || typeof parsed.id !== 'number' || parsed.exp < now) return null;
    if (!isAllowedAdminId(parsed.id)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function callTelegramApi<T = unknown>(
  method: string,
  payload?: Record<string, unknown>,
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const botToken = getTelegramBotToken();
  if (!botToken) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN serverda sozlanmagan' };
  }

  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
  return data;
}

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id: number;
    from?: TelegramUser;
    chat: { id: number; type: string };
    text?: string;
  };
  callback_query?: {
    id: string;
    from: TelegramUser;
    message?: { chat: { id: number } };
    data?: string;
  };
}

export async function handleTelegramWebhookUpdate(update: TelegramUpdate): Promise<void> {
  const msg = update.message;
  if (msg && msg.from && msg.chat) {
    const userId = msg.from.id;
    const chatId = msg.chat.id;
    const text = (msg.text || '').trim();

    if (!isAllowedAdminId(userId)) {
      await callTelegramApi('sendMessage', {
        chat_id: chatId,
        text: 'Kechirasiz, ushbu bot faqat UzMyShop administratorlari (Afzalbek va Ozodbek) uchun mo‘ljallangan.',
      });
      return;
    }

    const adminName = getAdminLabel(userId);
    const webAppUrl = getWebAppUrl();

    if (text.startsWith('/stats')) {
      try {
        const [products, orders] = await Promise.all([
          fetchBackendProducts().catch(() => null),
          fetchBackendOrders().catch(() => null),
        ]);
        const productCount = Array.isArray(products) ? products.length : 'ulanmagan';
        const orderCount = Array.isArray(orders) ? orders.length : 'ulanmagan';
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `UzMyShop holati (${adminName}):\n\nMahsulotlar: ${productCount}\nBuyurtmalar: ${orderCount}\n\nBoshqaruv panelini ochish uchun quyidagi tugmani bosing.`,
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Admin Panelni ochish', web_app: { url: webAppUrl } }],
            ],
          },
        });
      } catch {
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: 'Statistikani olishda xatolik yuz berdi. Admin panelni ochib backend ulanishini tekshiring.',
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Admin Panelni ochish', web_app: { url: webAppUrl } }],
            ],
          },
        });
      }
      return;
    }

    if (text.startsWith('/help')) {
      await callTelegramApi('sendMessage', {
        chat_id: chatId,
        text: `Salom, ${adminName}!\n\nMavjud buyruqlar:\n/start — Admin panel tugmasini chiqarish\n/admin — Mini ilovani ochish\n/stats — Do‘kon qisqa statistikasi`,
        reply_markup: {
          inline_keyboard: [
            [{ text: 'Admin Panelni ochish', web_app: { url: webAppUrl } }],
          ],
        },
      });
      return;
    }

    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: `Assalomu alaykum, ${adminName}!\n\nUzMyShop boshqaruv panelini ochish uchun quyidagi tugmani bosing.`,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'UzMyShop Admin Panel', web_app: { url: webAppUrl } }],
        ],
      },
    });
    return;
  }

  if (update.callback_query) {
    const cb = update.callback_query;
    await callTelegramApi('answerCallbackQuery', {
      callback_query_id: cb.id,
      text: isAllowedAdminId(cb.from.id) ? 'Tayyor' : 'Ruxsat yo‘q',
      show_alert: !isAllowedAdminId(cb.from.id),
    });
  }
}
