import crypto from 'node:crypto';
import net from 'node:net';

export interface AllowedAdminInfo {
  id: number;
  label: string;
}

export const DEFAULT_ALLOWED_ADMINS: AllowedAdminInfo[] = [
  { id: 7786233288, label: 'Afzalbek' },
  { id: 5830891629, label: 'Ozodbek' },
];

export const VERCEL_PANEL_URL = 'https://uzunited-panel.vercel.app';

const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || IN_MEMORY_SESSION_SECRET;
}

export function getTelegramBotToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
}

export function getTelegramWebhookSecret(): string {
  return process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || '';
}

export function getWebAppUrl(): string {
  const raw =
    process.env.WEBAPP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    VERCEL_PANEL_URL;
  return raw.replace(/\/+$/, '');
}

export function getAllowedAdmins(): AllowedAdminInfo[] {
  const envIds = process.env.TELEGRAM_ADMIN_IDS?.trim();
  if (!envIds) return DEFAULT_ALLOWED_ADMINS;

  const parsed = envIds
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isSafeInteger(n) && n > 0);

  if (!parsed.length) return DEFAULT_ALLOWED_ADMINS;

  const nameMap = new Map(DEFAULT_ALLOWED_ADMINS.map((a) => [a.id, a.label]));
  return Array.from(new Set(parsed)).map((id) => ({
    id,
    label: nameMap.get(id) || `Admin ${id}`,
  }));
}

export function isAllowedAdminId(userId: number): boolean {
  return getAllowedAdmins().some((a) => a.id === userId);
}

export function getAdminLabel(userId: number): string {
  return getAllowedAdmins().find((a) => a.id === userId)?.label || 'Administrator';
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (ipVersion === 6) {
    if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

export function validateExternalBackendUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Backend URL manzili noto‘g‘ri formatda');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Faqat http:// yoki https:// manzillari ruxsat etiladi');
  }
  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    throw new Error('Mahalliy yoki ichki tarmoq manzillari taqiqlangan');
  }
  return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/+$/, '');
}

interface RuntimeBackendState {
  backendUrl: string;
  adminKey: string;
}

const runtimeBackend: RuntimeBackendState = {
  backendUrl: (process.env.UZMYSHOP_BACKEND_URL || '').trim().replace(/\/+$/, ''),
  adminKey: (process.env.UZMYSHOP_ADMIN_KEY || '').trim(),
};

export function getRuntimeBackendConfig(): RuntimeBackendState {
  const envUrl = (process.env.UZMYSHOP_BACKEND_URL || '').trim().replace(/\/+$/, '');
  const envKey = (process.env.UZMYSHOP_ADMIN_KEY || '').trim();
  return {
    backendUrl: runtimeBackend.backendUrl || envUrl,
    adminKey: runtimeBackend.adminKey || envKey,
  };
}

export function updateRuntimeBackendConfig(next: { backendUrl?: string; adminKey?: string }): RuntimeBackendState {
  if (typeof next.backendUrl === 'string') {
    runtimeBackend.backendUrl = next.backendUrl ? validateExternalBackendUrl(next.backendUrl) : '';
  }
  if (typeof next.adminKey === 'string') {
    runtimeBackend.adminKey = next.adminKey.trim();
  }
  return getRuntimeBackendConfig();
}
