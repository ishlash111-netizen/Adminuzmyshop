import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  VERCEL_PANEL_URL,
  getAllowedAdmins,
  getRuntimeBackendConfig,
  getTelegramBotToken,
  getTelegramWebhookSecret,
  getWebAppUrl,
  updateRuntimeBackendConfig,
  validateExternalBackendUrl,
} from './config.ts';
import {
  type AdminSessionPayload,
  type TelegramUpdate,
  callTelegramApi,
  handleTelegramWebhookUpdate,
  verifyAdminSession,
  verifyTelegramInitData,
} from './telegram.ts';
import {
  confirmBackendOrder,
  createBackendProduct,
  deleteBackendProduct,
  fetchBackendMap,
  fetchBackendOrders,
  fetchBackendProducts,
  lookupBackendOrder,
  updateBackendProduct,
} from './backendProxy.ts';

interface AdminRequest extends Request {
  admin?: AdminSessionPayload;
}

function getBearerToken(req: Request): string {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

function requireAdminSession(req: AdminRequest, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  const session = verifyAdminSession(token);
  if (!session) {
    res.status(401).json({ error: 'Avtorizatsiya talab qilinadi. Telegram Mini App orqali kiring.' });
    return;
  }
  req.admin = session;
  next();
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function safeCompareSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const backend = getRuntimeBackendConfig();
    res.json({
      ok: true,
      botConfigured: Boolean(getTelegramBotToken()),
      backendConfigured: Boolean(backend.backendUrl),
      webhookUrl: `${VERCEL_PANEL_URL}/api/telegram/webhook`,
      webAppUrl: getWebAppUrl(),
      allowedAdmins: getAllowedAdmins(),
    });
  });

  app.post('/api/auth/telegram', (req: Request, res: Response) => {
    const initData = typeof req.body?.initData === 'string' ? req.body.initData : '';
    const result = verifyTelegramInitData(initData);
    if (!result.ok) {
      res.status(result.status).json({
        authorized: false,
        error: result.error,
        telegramId: result.user?.id ?? null,
        name: result.user?.first_name ?? null,
      });
      return;
    }

    res.json({
      authorized: true,
      token: result.token,
      admin: result.session,
    });
  });

  app.get('/api/auth/session', requireAdminSession, (req: AdminRequest, res: Response) => {
    res.json({
      authorized: true,
      admin: req.admin,
    });
  });

  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    const expectedSecret = getTelegramWebhookSecret();
    if (expectedSecret) {
      const incomingSecret = String(req.headers['x-telegram-bot-api-secret-token'] || '');
      if (!safeCompareSecret(incomingSecret, expectedSecret)) {
        res.status(401).json({ ok: false, error: 'Invalid webhook secret' });
        return;
      }
    }

    try {
      const update = (req.body || {}) as TelegramUpdate;
      await handleTelegramWebhookUpdate(update);
      res.json({ ok: true });
    } catch (err) {
      console.error('Telegram webhook error:', err instanceof Error ? err.message : err);
      res.status(200).json({ ok: true });
    }
  });

  app.post('/api/telegram/activate-webhook', async (_req: Request, res: Response) => {
    const botToken = getTelegramBotToken();
    if (!botToken) {
      res.status(503).json({ error: 'Serverda TELEGRAM_BOT_TOKEN sozlanmagan' });
      return;
    }

    const webAppUrl = getWebAppUrl();
    if (!webAppUrl.startsWith('https://')) {
      res.status(400).json({ error: 'Webhook faqat https:// domenida faollashtiriladi' });
      return;
    }

    const targetWebhookUrl = `${VERCEL_PANEL_URL}/api/telegram/webhook`;
    const webhookPayload: Record<string, unknown> = {
      url: targetWebhookUrl,
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: false,
    };
    const secret = getTelegramWebhookSecret();
    if (secret) {
      webhookPayload.secret_token = secret;
    }

    try {
      const hookRes = await callTelegramApi('setWebhook', webhookPayload);
      if (!hookRes.ok) {
        res.status(400).json({ error: hookRes.description || 'Webhook ulanmadi' });
        return;
      }

      await callTelegramApi('setChatMenuButton', {
        menu_button: {
          type: 'web_app',
          text: 'Admin Panel',
          web_app: { url: webAppUrl },
        },
      });

      res.json({ ok: true, webhookUrl: targetWebhookUrl, webAppUrl });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Telegram API bilan bog‘lanib bo‘lmadi',
      });
    }
  });

  app.get('/api/admin/config', requireAdminSession, (_req: AdminRequest, res: Response) => {
    const backend = getRuntimeBackendConfig();
    res.json({
      backendUrl: backend.backendUrl,
      hasAdminKey: Boolean(backend.adminKey),
      hasBotToken: Boolean(getTelegramBotToken()),
      hasWebhookSecret: Boolean(getTelegramWebhookSecret()),
      webAppUrl: getWebAppUrl(),
      webhookUrl: `${VERCEL_PANEL_URL}/api/telegram/webhook`,
      allowedAdmins: getAllowedAdmins(),
    });
  });

  app.post('/api/admin/config', requireAdminSession, (req: AdminRequest, res: Response) => {
    try {
      const nextUrl = typeof req.body?.backendUrl === 'string' ? req.body.backendUrl : undefined;
      const nextKey = typeof req.body?.adminKey === 'string' ? req.body.adminKey : undefined;
      const updated = updateRuntimeBackendConfig({
        backendUrl: nextUrl,
        adminKey: nextKey,
      });
      res.json({
        ok: true,
        backendUrl: updated.backendUrl,
        hasAdminKey: Boolean(updated.adminKey),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Sozlamalarni saqlashda xatolik',
      });
    }
  });

  app.get('/api/admin/telegram/webhook-info', requireAdminSession, async (_req: AdminRequest, res: Response) => {
    try {
      const [webhookInfo, botInfo] = await Promise.all([
        callTelegramApi('getWebhookInfo'),
        callTelegramApi('getMe'),
      ]);
      if (!webhookInfo.ok && !botInfo.ok) {
        res.status(503).json({
          error: webhookInfo.description || botInfo.description || 'Telegram API bilan bog‘lanib bo‘lmadi',
        });
        return;
      }
      res.json({
        ok: true,
        webhook: webhookInfo.result || null,
        bot: botInfo.result || null,
        recommendedWebhookUrl: `${VERCEL_PANEL_URL}/api/telegram/webhook`,
        webAppUrl: getWebAppUrl(),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Telegram webhook ma’lumotini olishda xatolik',
      });
    }
  });

  app.post('/api/admin/telegram/set-webhook', requireAdminSession, async (req: AdminRequest, res: Response) => {
    try {
      const rawWebhookUrl =
        typeof req.body?.webhookUrl === 'string' && req.body.webhookUrl.trim()
          ? req.body.webhookUrl.trim()
          : `${VERCEL_PANEL_URL}/api/telegram/webhook`;
      const validatedWebhookUrl = validateExternalBackendUrl(rawWebhookUrl);
      if (!validatedWebhookUrl.startsWith('https://')) {
        res.status(400).json({ error: 'Telegram webhook manzili https:// bilan boshlanishi shart' });
        return;
      }

      const webhookPayload: Record<string, unknown> = {
        url: validatedWebhookUrl,
        allowed_updates: ['message', 'callback_query'],
        drop_pending_updates: false,
      };
      const secret = getTelegramWebhookSecret();
      if (secret) {
        webhookPayload.secret_token = secret;
      }

      const setHookRes = await callTelegramApi('setWebhook', webhookPayload);
      if (!setHookRes.ok) {
        res.status(400).json({ error: setHookRes.description || 'Webhook o‘rnatilmadi' });
        return;
      }

      const webAppUrl = getWebAppUrl();
      await callTelegramApi('setChatMenuButton', {
        menu_button: {
          type: 'web_app',
          text: 'Admin Panel',
          web_app: { url: webAppUrl },
        },
      });

      const infoRes = await callTelegramApi('getWebhookInfo');
      res.json({
        ok: true,
        webhookUrl: validatedWebhookUrl,
        webAppUrl,
        webhook: infoRes.result || null,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Webhook sozlashda xatolik',
      });
    }
  });

  app.get('/api/shop/products', requireAdminSession, async (_req: AdminRequest, res: Response) => {
    try {
      const products = await fetchBackendProducts();
      res.json({ products });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Mahsulotlarni yuklab bo‘lmadi',
      });
    }
  });

  app.post('/api/shop/products', requireAdminSession, async (req: AdminRequest, res: Response) => {
    try {
      const body = req.body || {};
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const cat = typeof body.cat === 'string' ? body.cat.trim() : 'Elektronika';
      const price = Number(body.price);
      const old = Number(body.old || 0);
      const em = typeof body.em === 'string' && body.em.trim() ? body.em.trim().slice(0, 8) : '🛍️';
      const desc = typeof body.desc === 'string' ? body.desc.trim() : '';
      const img = sanitizeImageUrl(body.img);

      if (!name || !Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'Mahsulot nomi va musbat narxi kiritilishi shart' });
        return;
      }

      const product = {
        id: Number(body.id) || Date.now(),
        name,
        cat,
        price: Math.round(price),
        old: Number.isFinite(old) && old > price ? Math.round(old) : 0,
        rate: Number.isFinite(Number(body.rate)) ? Number(body.rate) : 4.8,
        sold: Number.isFinite(Number(body.sold)) ? Number(body.sold) : 0,
        em,
        desc,
        ...(img ? { img } : {}),
      };

      await createBackendProduct(product);
      res.status(201).json({ ok: true, product });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Mahsulot qo‘shib bo‘lmadi',
      });
    }
  });

  app.put('/api/shop/products/:id', requireAdminSession, async (req: AdminRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Mahsulot ID topilmadi' });
        return;
      }
      const body = req.body || {};
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const price = Number(body.price);
      if (!name || !Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'Mahsulot nomi va musbat narxi kiritilishi shart' });
        return;
      }
      const old = Number(body.old || 0);
      const img = sanitizeImageUrl(body.img);

      const updated = {
        id: Number(id) || Date.now(),
        name,
        cat: typeof body.cat === 'string' ? body.cat.trim() : 'Elektronika',
        price: Math.round(price),
        old: Number.isFinite(old) && old > price ? Math.round(old) : 0,
        rate: Number.isFinite(Number(body.rate)) ? Number(body.rate) : 4.8,
        sold: Number.isFinite(Number(body.sold)) ? Number(body.sold) : 0,
        em: typeof body.em === 'string' && body.em.trim() ? body.em.trim().slice(0, 8) : '🛍️',
        desc: typeof body.desc === 'string' ? body.desc.trim() : '',
        ...(img ? { img } : {}),
      };

      await updateBackendProduct(id, updated);
      res.json({ ok: true, product: updated });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Mahsulotni yangilab bo‘lmadi',
      });
    }
  });

  app.delete('/api/shop/products/:id', requireAdminSession, async (req: AdminRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Mahsulot ID topilmadi' });
        return;
      }
      await deleteBackendProduct(id);
      res.json({ ok: true });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Mahsulotni o‘chirib bo‘lmadi',
      });
    }
  });

  app.get('/api/shop/orders', requireAdminSession, async (_req: AdminRequest, res: Response) => {
    try {
      const orders = await fetchBackendOrders();
      res.json({ orders });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Buyurtmalarni yuklab bo‘lmadi',
      });
    }
  });

  app.get('/api/shop/orders/:id', requireAdminSession, async (req: AdminRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const token = typeof req.query.token === 'string' ? req.query.token : undefined;
      const order = await lookupBackendOrder(id, token);
      res.json({ order });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Buyurtma topilmadi',
      });
    }
  });

  app.post('/api/shop/orders/:id/confirm', requireAdminSession, async (req: AdminRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const body = req.body || {};
      const result = await confirmBackendOrder(id, {
        token: typeof body.token === 'string' ? body.token : undefined,
        amount: body.amount !== undefined ? Number(body.amount) : undefined,
        status: typeof body.status === 'string' ? body.status : undefined,
      });
      res.json({ ok: true, result });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Buyurtmani tasdiqlab bo‘lmadi',
      });
    }
  });

  app.get('/api/shop/map', requireAdminSession, async (_req: AdminRequest, res: Response) => {
    try {
      const map = await fetchBackendMap();
      res.json(map);
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'BTS Cargo punktlarini yuklab bo‘lmadi',
      });
    }
  });

  return app;
}
