import type {
  AdminConfigInfo,
  AdminUser,
  PublicHealthInfo,
  ShopMapData,
  ShopOrder,
  ShopProduct,
  TelegramWebhookStatus,
} from '../types.ts';

async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = new Error(String(data.error || `Server xatosi (${res.status})`)) as Error & {
      status?: number;
      telegramId?: number | null;
      telegramName?: string | null;
    };
    err.status = res.status;
    err.telegramId = (data.telegramId as number | null | undefined) ?? null;
    err.telegramName = (data.name as string | null | undefined) ?? null;
    throw err;
  }

  return data as T;
}

export function fetchHealth(): Promise<PublicHealthInfo> {
  return apiRequest<PublicHealthInfo>('/api/health');
}

export function activateWebhook(): Promise<{ ok: boolean; webhookUrl: string; webAppUrl: string }> {
  return apiRequest('/api/telegram/activate-webhook', { method: 'POST' });
}

export function authenticateTelegram(initData: string): Promise<{
  authorized: boolean;
  token: string;
  admin: AdminUser;
}> {
  return apiRequest('/api/auth/telegram', {
    method: 'POST',
    body: { initData },
  });
}

export function fetchAdminConfig(token: string): Promise<AdminConfigInfo> {
  return apiRequest<AdminConfigInfo>('/api/admin/config', { token });
}

export function saveAdminConfig(
  token: string,
  payload: { backendUrl?: string; adminKey?: string },
): Promise<{ ok: boolean; backendUrl: string; hasAdminKey: boolean }> {
  return apiRequest('/api/admin/config', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function fetchWebhookStatus(token: string): Promise<TelegramWebhookStatus> {
  return apiRequest<TelegramWebhookStatus>('/api/admin/telegram/webhook-info', { token });
}

export function configureTelegramWebhook(
  token: string,
  webhookUrl?: string,
): Promise<{ ok: boolean; webhookUrl: string; webAppUrl: string; webhook: TelegramWebhookStatus['webhook'] }> {
  return apiRequest('/api/admin/telegram/set-webhook', {
    method: 'POST',
    token,
    body: { webhookUrl },
  });
}

export async function fetchProducts(token: string): Promise<ShopProduct[]> {
  const res = await apiRequest<{ products: ShopProduct[] }>('/api/shop/products', { token });
  return res.products || [];
}

export function createProduct(
  token: string,
  product: Omit<ShopProduct, 'id' | 'rate' | 'sold'> & { id?: number },
): Promise<{ ok: boolean; product: ShopProduct }> {
  return apiRequest('/api/shop/products', {
    method: 'POST',
    token,
    body: product,
  });
}

export function updateProduct(
  token: string,
  id: number,
  product: Partial<ShopProduct>,
): Promise<{ ok: boolean; product: ShopProduct }> {
  return apiRequest(`/api/shop/products/${encodeURIComponent(String(id))}`, {
    method: 'PUT',
    token,
    body: product,
  });
}

export function deleteProduct(token: string, id: number): Promise<{ ok: boolean }> {
  return apiRequest(`/api/shop/products/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
    token,
  });
}

export async function fetchOrders(token: string): Promise<ShopOrder[]> {
  const res = await apiRequest<{ orders: ShopOrder[] }>('/api/shop/orders', { token });
  return res.orders || [];
}

export async function lookupOrder(token: string, id: string, orderToken?: string): Promise<ShopOrder> {
  const qs = orderToken ? `?token=${encodeURIComponent(orderToken)}` : '';
  const res = await apiRequest<{ order: ShopOrder }>(`/api/shop/orders/${encodeURIComponent(id)}${qs}`, { token });
  return res.order;
}

export function confirmOrder(
  token: string,
  id: string | number,
  payload: { token?: string; amount?: number; status?: string },
): Promise<{ ok: boolean }> {
  return apiRequest(`/api/shop/orders/${encodeURIComponent(String(id))}/confirm`, {
    method: 'POST',
    token,
    body: payload,
  });
}

export function fetchMapPoints(token: string): Promise<ShopMapData> {
  return apiRequest<ShopMapData>('/api/shop/map', { token });
}
