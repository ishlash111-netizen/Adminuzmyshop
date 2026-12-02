import { AlertTriangle, ArrowRight, Package, ShoppingBag, MapPin, Percent } from 'lucide-react';
import type { AdminConfigInfo, AdminTab, BtsPoint, ShopOrder, ShopProduct } from '../types.ts';

interface OverviewViewProps {
  products: ShopProduct[];
  orders: ShopOrder[];
  points: BtsPoint[];
  config: AdminConfigInfo | null;
  loading: boolean;
  backendError: string;
  onNavigate: (tab: AdminTab) => void;
  onAddProduct: () => void;
}

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function OverviewView({
  products,
  orders,
  points,
  config,
  loading,
  backendError,
  onNavigate,
  onAddProduct,
}: OverviewViewProps) {
  const discountedCount = products.filter((p) => p.old > p.price).length;
  const totalRevenue = orders.reduce((acc, o) => acc + Number(o.amount ?? o.total ?? 0), 0);
  const topProducts = [...products].sort((a, b) => b.sold - a.sold).slice(0, 5);
  const recentOrders = [...orders].slice(-5).reverse();

  return (
    <div className="space-y-6">
      {(!config?.backendUrl || backendError) && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                {config?.backendUrl ? 'UzMyShopser bilan ulanishda xatolik' : 'UzMyShopser backend manzili kiritilmagan'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-amber-800 dark:text-amber-300/90">
                {backendError ||
                  'Mahsulotlar, buyurtmalar va BTS Cargo punktlarini boshqarish uchun UzMyShopser server manzilini kiriting.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Sozlamalarga o‘tish
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Mahsulotlar</span>
            <Package className="w-4 h-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {loading ? '—' : fmt(products.length)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Katalogdagi tovarlar</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Chegirmalar</span>
            <Percent className="w-4 h-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {loading ? '—' : fmt(discountedCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Aksiyadagi tovarlar</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Buyurtmalar</span>
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {loading ? '—' : fmt(orders.length)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {totalRevenue > 0 ? `${fmt(totalRevenue)} so‘m` : 'Serverdan olinadi'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>BTS Punktlar</span>
            <MapPin className="w-4 h-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {loading ? '—' : fmt(points.length)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Yetkazib berish nuqtalari</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Ommabop mahsulotlar</h2>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Barchasi
            </button>
          </div>
          {topProducts.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              <p>Hozircha mahsulotlar yuklanmadi.</p>
              <button
                type="button"
                onClick={onAddProduct}
                className="mt-3 min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Birinchi mahsulotni qo‘shish
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topProducts.map((p) => (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {p.em} {p.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {p.cat} · ★ {p.rate.toFixed(1)} · {fmt(p.sold)} sotilgan
                    </div>
                  </div>
                  <div className="text-sm font-semibold font-mono tabular-nums whitespace-nowrap shrink-0">
                    {fmt(p.price)} so‘m
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">So‘nggi buyurtmalar</h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Tekshirish
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Buyurtmalar ro‘yxati bo‘sh yoki backendda alohida ID bo‘yicha tekshiriladi.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentOrders.map((o) => (
                <div key={String(o.id)} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium font-mono tabular-nums">
                      #{String(o.id)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {o.phone || 'Telefon ko‘rsatilmagan'} · {o.status || 'pending'}
                    </div>
                  </div>
                  <div className="text-sm font-semibold font-mono tabular-nums whitespace-nowrap shrink-0">
                    {fmt(Number(o.amount ?? o.total ?? 0))} so‘m
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
