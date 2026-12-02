export type AdminTab = 'overview' | 'products' | 'orders' | 'points' | 'settings';

export interface AdminUser {
  id: number;
  name: string;
  username: string;
  label: string;
  iat?: number;
  exp?: number;
}

export interface AllowedAdminInfo {
  id: number;
  label: string;
}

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

export interface ShopOrderItem {
  id?: number | string;
  name?: string;
  n?: string;
  qty?: number;
  q?: number;
  price?: number;
}

export interface ShopOrder {
  id: string | number;
  status?: string;
  amount?: number;
  total?: number;
  phone?: string;
  pointId?: string | number | null;
  items?: ShopOrderItem[];
  createdAt?: string;
  date?: string;
  token?: string;
  customerName?: string;
}

export interface BtsPoint {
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
}

export interface BtsRegion {
  id: string;
  label: string;
}

export interface ShopMapData {
  center?: [number, number];
  zoom?: number;
  points: BtsPoint[];
  regions?: BtsRegion[];
}

export interface AdminConfigInfo {
  backendUrl: string;
  hasAdminKey: boolean;
  hasBotToken: boolean;
  hasWebhookSecret: boolean;
  webAppUrl: string;
  webhookUrl: string;
  allowedAdmins: AllowedAdminInfo[];
}

export interface TelegramWebhookStatus {
  ok: boolean;
  webhook: {
    url?: string;
    has_custom_certificate?: boolean;
    pending_update_count?: number;
    last_error_message?: string;
    last_error_date?: number;
  } | null;
  bot: {
    id?: number;
    first_name?: string;
    username?: string;
  } | null;
  recommendedWebhookUrl: string;
  webAppUrl: string;
}

export interface PublicHealthInfo {
  ok: boolean;
  botConfigured: boolean;
  backendConfigured: boolean;
  webhookUrl: string;
  webAppUrl: string;
  allowedAdmins: AllowedAdminInfo[];
}
