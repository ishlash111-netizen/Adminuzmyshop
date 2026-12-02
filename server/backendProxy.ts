import { getRuntimeBackendConfig } from './config.ts';

export interface ShopProduct {
  id: number;
  name: string;
  cat: string;
  price: number;
  old: number;
  rate: number;
  sold: number;
  em: string;
  desc: string;
  img?: string;
}

export interface ShopOrder {
  id: string | number;
  status?: string;
  amount?: number;
  total?: number;
  phone?: string;
  pointId?: string | number | null;
  items?: Array<{ id?: number | string; name?: string; n?: string; qty?: number; q?: number; price?: number }>;
  createdAt?: string;
  date?: string;
  token?: string;
  customerName?: string;
}

export interface ShopMapData {
  center?: [number, number];
  zoom?: number;
  points: Array<{
    id: string | number;
    name: string;
    address?: string;
    cityOrDistrict?: string;
    region?: string;
    regionLabel?: string;
    hours?: string;
    phone?: string;
    lat?: number;
    lon?: number;
    hasFittingRoom?: boolean;
    maxWeightKg?: number;
  }>;
  regions?: Array<{ id: string; label: string }>;
  districts?: Array<{ name: string; shortName?: string; region?: string; lat: number; lon: number }>;
}

function requireBackendUrl(): { backendUrl: string; adminKey: string } {
  const cfg = getRuntimeBackendConfig();
  if (!cfg.backendUrl) {
    throw new Error('UzMyShopser backend manzili sozlanmagan');
  }
  return cfg;
}

async function requestBackend<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    includeAdminKey?: boolean;
  } = {},
): Promise<T> {
  const { backendUrl, adminKey } = requireBackendUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.includeAdminKey && adminKey) {
    headers['X-Admin-Key'] = adminKey;
  }

  const res = await fetch(`${backendUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(10000),
  });

  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { message: text };
  }

  if (!res.ok) {
    const errMsg =
      (parsed && typeof parsed === 'object' && ('error' in parsed || 'message' in parsed)
        ? String((parsed as { error?: string; message?: string }).error || (parsed as { message?: string }).message)
        : '') || `Backend HTTP ${res.status}`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return parsed as T;
}

export async function fetchBackendProducts(): Promise<ShopProduct[]> {
  const data = await requestBackend<unknown>('/api/products');
  if (!Array.isArray(data)) return [];
  return data.map((x) => {
    const item = x as Record<string, unknown>;
    return {
      id: Number(item.id),
      name: String(item.name || ''),
      cat: String(item.cat || 'Elektronika'),
      price: Number(item.price || 0),
      old: Number(item.old || 0),
      rate: Number(item.rate || 4.5),
      sold: Number(item.sold || 0),
      em: String(item.em || '🛍️'),
      desc: String(item.desc || ''),
      img: item.img ? String(item.img) : undefined,
    };
  });
}

export async function createBackendProduct(product: ShopProduct): Promise<unknown> {
  return requestBackend('/api/products', {
    method: 'POST',
    body: product,
    includeAdminKey: true,
  });
}

export async function updateBackendProduct(id: string | number, product: Partial<ShopProduct>): Promise<unknown> {
  try {
    return await requestBackend(`/api/products/${encodeURIComponent(String(id))}`, {
      method: 'PUT',
      body: product,
      includeAdminKey: true,
    });
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404 || status === 405) {
      try {
        return await requestBackend(`/api/products/${encodeURIComponent(String(id))}`, {
          method: 'PATCH',
          body: product,
          includeAdminKey: true,
        });
      } catch (patchErr) {
        const patchStatus = (patchErr as { status?: number }).status;
        if (patchStatus === 404 || patchStatus === 405) {
          // UzMyShopser ba'zi versiyalarida faqat POST va DELETE bor
          await requestBackend(`/api/products/${encodeURIComponent(String(id))}`, {
            method: 'DELETE',
            includeAdminKey: true,
          });
          return requestBackend('/api/products', {
            method: 'POST',
            body: { ...product, id: Number(id) },
            includeAdminKey: true,
          });
        }
        throw patchErr;
      }
    }
    throw err;
  }
}

export async function deleteBackendProduct(id: string | number): Promise<unknown> {
  return requestBackend(`/api/products/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
    includeAdminKey: true,
  });
}

export async function fetchBackendOrders(): Promise<ShopOrder[]> {
  const endpoints = ['/api/admin/orders', '/api/orders'];
  let lastErr: unknown = null;
  for (const ep of endpoints) {
    try {
      const data = await requestBackend<unknown>(ep, { includeAdminKey: true });
      if (Array.isArray(data)) return data as ShopOrder[];
      if (data && typeof data === 'object' && Array.isArray((data as { orders?: unknown }).orders)) {
        return (data as { orders: ShopOrder[] }).orders;
      }
      return [];
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number }).status;
      if (status === 401 || status === 403) throw err;
    }
  }
  if (lastErr) throw lastErr;
  return [];
}

export async function lookupBackendOrder(id: string, token?: string): Promise<ShopOrder> {
  const qs = token ? `?token=${encodeURIComponent(token)}` : '';
  return requestBackend<ShopOrder>(`/api/orders/${encodeURIComponent(id)}${qs}`, {
    includeAdminKey: true,
  });
}

export async function confirmBackendOrder(
  id: string,
  payload: { token?: string; amount?: number; status?: string },
): Promise<unknown> {
  try {
    return await requestBackend(`/api/orders/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
      body: payload,
      includeAdminKey: true,
    });
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404 || status === 405) {
      return requestBackend(`/api/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: payload,
        includeAdminKey: true,
      });
    }
    throw err;
  }
}

export async function fetchBackendMap(): Promise<ShopMapData> {
  const data = await requestBackend<unknown>('/api/map');
  if (Array.isArray(data)) {
    return { points: data as ShopMapData['points'], regions: [], districts: [] };
  }
  const obj = (data || {}) as Partial<ShopMapData>;
  return {
    center: obj.center,
    zoom: obj.zoom,
    points: Array.isArray(obj.points) ? obj.points : [],
    regions: Array.isArray(obj.regions) ? obj.regions : [],
    districts: Array.isArray(obj.districts) ? obj.districts : [],
  };
}
