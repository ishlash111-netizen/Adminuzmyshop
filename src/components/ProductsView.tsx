import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ShopProduct } from '../types.ts';

const CATEGORIES = ['Barchasi', 'Elektronika', 'Kiyim', 'Uy-ro‘zg‘or', 'Oziq-ovqat', 'Go‘zallik', 'Sport'];

interface ProductsViewProps {
  products: ShopProduct[];
  loading: boolean;
  onAdd: () => void;
  onEdit: (product: ShopProduct) => void;
  onDelete: (id: number) => Promise<void>;
}

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function ProductsView({ products, loading, onAdd, onEdit, onDelete }: ProductsViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Barchasi');
  const [sortBy, setSortBy] = useState<'pop' | 'cheap' | 'exp' | 'rate'>('pop');
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== 'Barchasi' && p.cat !== category) return false;
      if (!q) return true;
      return `${p.name} ${p.cat} ${p.desc}`.toLowerCase().includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'cheap') return a.price - b.price;
      if (sortBy === 'exp') return b.price - a.price;
      if (sortBy === 'rate') return b.rate - a.rate;
      return b.sold - a.sold;
    });
  }, [products, query, category, sortBy]);

  async function handleConfirmDelete() {
    if (confirmId === null) return;
    setDeleting(true);
    try {
      await onDelete(confirmId);
      setConfirmId(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Mahsulot nomi yoki tavsifi bo‘yicha qidirish..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'pop' | 'cheap' | 'exp' | 'rate')}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Saralash"
            >
              <option value="pop">Ommabop</option>
              <option value="cheap">Arzonroq</option>
              <option value="exp">Qimmatroq</option>
              <option value="rate">Yuqori reyting</option>
            </select>

            <button
              type="button"
              onClick={onAdd}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Qo‘shish
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                category === cat
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm font-medium">Mos mahsulot topilmadi</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Qidiruv so‘zini o‘zgartiring yoki yangi mahsulot qo‘shing.
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Mahsulot qo‘shish
          </button>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Mahsulot</th>
                  <th className="py-3 px-4">Turkum</th>
                  <th className="py-3 px-4 text-right">Narxi</th>
                  <th className="py-3 px-4 text-right">Eski narx</th>
                  <th className="py-3 px-4 text-right">Sotilgan</th>
                  <th className="py-3 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl shrink-0">{p.em}</span>
                        <div className="min-w-0">
                          <div className="font-medium truncate max-w-[260px]">{p.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            ID: {p.id} · ★ {p.rate.toFixed(1)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {p.cat}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                      {fmt(p.price)} so‘m
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {p.old > 0 ? `${fmt(p.old)} so‘m` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {fmt(p.sold)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(p)}
                          className="min-w-[40px] min-h-[40px] rounded-lg inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Tahrirlash"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(p.id)}
                          className="min-w-[40px] min-h-[40px] rounded-lg inline-flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                          aria-label="O‘chirish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">
                    {p.em} {p.name}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {p.cat} · ★ {p.rate.toFixed(1)} · {fmt(p.sold)} sotilgan
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-sm font-bold font-mono tabular-nums">
                      {fmt(p.price)} so‘m
                    </span>
                    {p.old > 0 && (
                      <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                        {fmt(p.old)} so‘m
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(p)}
                    className="min-w-[44px] min-h-[44px] rounded-xl inline-flex items-center justify-center border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    aria-label="Tahrirlash"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(p.id)}
                    className="min-w-[44px] min-h-[44px] rounded-xl inline-flex items-center justify-center border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400"
                    aria-label="O‘chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {confirmId !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold">Mahsulotni o‘chirish</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Ushbu mahsulot UzMyShopser backend katalogidan o‘chiriladi. Davom etasizmi?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmId(null)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold"
              >
                {deleting ? 'O‘chirilmoqda...' : 'O‘chirish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
