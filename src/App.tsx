import {
  LayoutDashboard,
  MapPin,
  Moon,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AccessGate } from './components/AccessGate.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { PointsView } from './components/PointsView.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { ProductsView } from './components/ProductsView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import {
  authenticateTelegram,
  configureTelegramWebhook,
  confirmOrder,
  createProduct,
  deleteProduct,
  fetchAdminConfig,
  fetchHealth,
  fetchMapPoints,
  fetchOrders,
  fetchProducts,
  fetchWebhookStatus,
  lookupOrder,
  saveAdminConfig,
  updateProduct,
} from './lib/api.ts';
import { initTelegramMiniApp, triggerHaptic } from './lib/telegram.ts';
import type {
  AdminConfigInfo,
  AdminTab,
  AdminUser,
  BtsPoint,
  BtsRegion,
  PublicHealthInfo,
  ShopOrder,
  ShopProduct,
  TelegramWebhookStatus,
} from './types.ts';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Boshqaruv', shortLabel: 'Asosiy', icon: LayoutDashboard },
  { id: 'products', label: 'Mahsulotlar', shortLabel: 'Tovarlar', icon: Package },
  { id: 'orders', label: 'Buyurtmalar', shortLabel: 'Buyurtma', icon: ShoppingBag },
  { id: 'points', label: 'BTS Punktlar', shortLabel: 'Punktlar', icon: MapPin },
  { id: 'settings', label: 'Bot va Sozlamalar', shortLabel: 'Sozlama', icon: Settings },
];

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const tgScheme = window.Telegram?.WebApp?.colorScheme;
    if (tgScheme === 'dark') return true;
    if (tgScheme === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [rejectedTelegramId, setRejectedTelegramId] = useState<number | null>(null);
  const [rejectedName, setRejectedName] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState('');
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [health, setHealth] = useState<PublicHealthInfo | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [config, setConfig] = useState<AdminConfigInfo | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<TelegramWebhookStatus | null>(null);
  const [loadingWebhook, setLoadingWebhook] = useState(false);

  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [points, setPoints] = useState<BtsPoint[]>([]);
  const [regions, setRegions] = useState<BtsRegion[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [backendError, setBackendError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ShopProduct | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }, []);

  const loadShopData = useCallback(async (token: string) => {
    setLoadingData(true);
    setBackendError('');
    try {
      const cfg = await fetchAdminConfig(token);
      setConfig(cfg);

      if (!cfg.backendUrl) {
        setProducts([]);
        setOrders([]);
        setPoints([]);
        setRegions([]);
        setLoadingData(false);
        return;
      }

      const [prodRes, ordRes, mapRes] = await Promise.allSettled([
        fetchProducts(token),
        fetchOrders(token),
        fetchMapPoints(token),
      ]);

      const errors: string[] = [];
      if (prodRes.status === 'fulfilled') {
        setProducts(prodRes.value);
      } else {
        errors.push(prodRes.reason instanceof Error ? prodRes.reason.message : 'Mahsulotlar yuklanmadi');
      }

      if (ordRes.status === 'fulfilled') {
        setOrders(ordRes.value);
      }

      if (mapRes.status === 'fulfilled') {
        setPoints(mapRes.value.points || []);
        setRegions(mapRes.value.regions || []);
      }

      if (errors.length > 0) {
        setBackendError(errors[0]);
      }
    } catch (err) {
      setBackendError(err instanceof Error ? err.message : 'Ma’lumotlarni yuklashda xatolik');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const refreshWebhookInfo = useCallback(async (token: string) => {
    setLoadingWebhook(true);
    try {
      const info = await fetchWebhookStatus(token);
      setWebhookStatus(info);
    } catch {
      // Webhook info optional when bot token is not set yet
    } finally {
      setLoadingWebhook(false);
    }
  }, []);

  const runAuth = useCallback(async () => {
    setAuthLoading(true);
    setAuthError('');
    setRejectedTelegramId(null);
    setRejectedName(null);

    const tg = initTelegramMiniApp();
    if (tg?.colorScheme) {
      setDark(tg.colorScheme === 'dark');
    }

    try {
      const healthData = await fetchHealth();
      setHealth(healthData);
    } catch {
      // Non-blocking health check
    }

    const initData = tg?.initData || '';
    if (!initData) {
      setAuthLoading(false);
      setAuthError(
        'Telegram WebApp ma’lumotlari aniqlanmadi. Admin panelni faqat Telegram bot ichidagi Mini App tugmasi orqali oching.',
      );
      return;
    }

    try {
      const res = await authenticateTelegram(initData);
      setSessionToken(res.token);
      setAdmin(res.admin);
      triggerHaptic('success');
      await Promise.all([loadShopData(res.token), refreshWebhookInfo(res.token)]);
    } catch (err) {
      const e = err as Error & { telegramId?: number | null; telegramName?: string | null };
      setRejectedTelegramId(e.telegramId ?? null);
      setRejectedName(e.telegramName ?? null);
      setAuthError(e.message || 'Kirish tasdiqlanmadi');
      triggerHaptic('error');
    } finally {
      setAuthLoading(false);
    }
  }, [loadShopData, refreshWebhookInfo]);

  useEffect(() => {
    void runAuth();
  }, [runAuth]);

  async function handleSaveProduct(payload: {
    id?: number;
    name: string;
    cat: string;
    price: number;
    old: number;
    em: string;
    desc: string;
    img?: string;
  }) {
    if (!sessionToken) return;
    setSavingProduct(true);
    try {
      if (payload.id) {
        const res = await updateProduct(sessionToken, payload.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === payload.id ? res.product : p)));
        showToast('Mahsulot yangilandi');
      } else {
        const res = await createProduct(sessionToken, payload);
        setProducts((prev) => [res.product, ...prev]);
        showToast('Yangi mahsulot qo‘shildi');
      }
      triggerHaptic('success');
      setModalOpen(false);
      setEditingProduct(null);
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(id: number) {
    if (!sessionToken) return;
    await deleteProduct(sessionToken, id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    triggerHaptic('light');
    showToast('Mahsulot o‘chirildi');
  }

  async function handleConfirmOrder(
    id: string | number,
    payload: { token?: string; amount?: number; status?: string },
  ) {
    if (!sessionToken) return;
    await confirmOrder(sessionToken, id, payload);
    setOrders((prev) =>
      prev.map((o) => (String(o.id) === String(id) ? { ...o, status: payload.status || 'paid' } : o)),
    );
    triggerHaptic('success');
    showToast('Buyurtma tasdiqlandi');
  }

  async function handleSaveBackend(payload: { backendUrl: string; adminKey: string }) {
    if (!sessionToken) return;
    await saveAdminConfig(sessionToken, payload);
    await loadShopData(sessionToken);
    triggerHaptic('success');
  }

  async function handleSetWebhook(webhookUrl: string) {
    if (!sessionToken) return;
    await configureTelegramWebhook(sessionToken, webhookUrl);
    await refreshWebhookInfo(sessionToken);
    triggerHaptic('success');
  }

  if (!admin || !sessionToken) {
    return (
      <AccessGate
        loading={authLoading}
        error={authError}
        rejectedTelegramId={rejectedTelegramId}
        rejectedName={rejectedName}
        health={health}
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        onRetry={() => void runAuth()}
      />
    );
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === tab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
        <div className="h-14 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center">
          <span className="text-base font-bold tracking-tight whitespace-nowrap">UzMyShop Admin</span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="font-semibold text-sm truncate">{admin.label || admin.name}</div>
          <div className="mt-0.5 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            ID: {admin.id}
            {admin.username ? ` · @${admin.username}` : ''}
          </div>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-8">
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="lg:hidden text-sm font-bold whitespace-nowrap">UzMyShop</span>
            <span className="lg:hidden text-slate-300 dark:text-slate-700">/</span>
            <h1 className="text-sm sm:text-base font-semibold truncate">{activeNav.label}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Mavzuni almashtirish"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Yangi mahsulot</span>
              <span className="sm:hidden">Qo‘shish</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {tab === 'overview' && (
            <OverviewView
              products={products}
              orders={orders}
              points={points}
              config={config}
              loading={loadingData}
              backendError={backendError}
              onNavigate={setTab}
              onAddProduct={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
            />
          )}

          {tab === 'products' && (
            <ProductsView
              products={products}
              loading={loadingData}
              onAdd={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              onEdit={(p) => {
                setEditingProduct(p);
                setModalOpen(true);
              }}
              onDelete={handleDeleteProduct}
            />
          )}

          {tab === 'orders' && (
            <OrdersView
              orders={orders}
              loading={loadingData}
              onRefresh={() => loadShopData(sessionToken)}
              onLookupOrder={(id, token) => lookupOrder(sessionToken, id, token)}
              onConfirmOrder={handleConfirmOrder}
            />
          )}

          {tab === 'points' && (
            <PointsView points={points} regions={regions} loading={loadingData} />
          )}

          {tab === 'settings' && (
            <SettingsView
              admin={admin}
              config={config}
              webhookStatus={webhookStatus}
              loadingWebhook={loadingWebhook}
              onSaveBackend={handleSaveBackend}
              onRefreshWebhook={() => refreshWebhookInfo(sessionToken)}
              onSetWebhook={handleSetWebhook}
            />
          )}
        </main>
      </div>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setTab(item.id);
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {modalOpen && (
        <ProductModal
          initial={editingProduct}
          saving={savingProduct}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
        />
      )}

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
