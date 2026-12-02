import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ShopProduct } from '../types.ts';

const CATEGORIES = ['Elektronika', 'Kiyim', 'Uy-ro‘zg‘or', 'Oziq-ovqat', 'Go‘zallik', 'Sport'];
const EMOJIS = ['📱', '💻', '🎧', '⌚', '🧥', '👟', '🥤', '🍯', '🧴', '🏋️', '🛍️'];

interface ProductModalProps {
  initial?: ShopProduct | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: {
    id?: number;
    name: string;
    cat: string;
    price: number;
    old: number;
    em: string;
    desc: string;
    img?: string;
  }) => Promise<void>;
}

export function ProductModal({ initial, saving, onClose, onSave }: ProductModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [cat, setCat] = useState(initial?.cat || CATEGORIES[0]);
  const [price, setPrice] = useState(initial?.price ? String(initial.price) : '');
  const [oldPrice, setOldPrice] = useState(initial?.old ? String(initial.old) : '');
  const [em, setEm] = useState(initial?.em || '🛍️');
  const [img, setImg] = useState(initial?.img || '');
  const [desc, setDesc] = useState(initial?.desc || '');
  const [formError, setFormError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    const numPrice = Number(price);
    const numOld = Number(oldPrice || 0);
    if (!name.trim()) {
      setFormError('Mahsulot nomini kiriting');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setFormError('To‘g‘ri narx kiriting');
      return;
    }

    try {
      await onSave({
        ...(initial?.id ? { id: initial.id } : {}),
        name: name.trim(),
        cat,
        price: Math.round(numPrice),
        old: Number.isFinite(numOld) && numOld > numPrice ? Math.round(numOld) : 0,
        em: em.trim() || '🛍️',
        desc: desc.trim(),
        ...(img.trim() ? { img: img.trim() } : {}),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Saqlab bo‘lmadi');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-slate-900 px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold">
            {initial ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot qo‘shish'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-lg inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Mahsulot nomi
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Smartfon Nova X12"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Turkum
              </label>
              <select
                value={cat}
                onChange={(e) => setCat(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Belgi (Emoji)
              </label>
              <input
                type="text"
                value={em}
                onChange={(e) => setEm(e.target.value)}
                maxLength={8}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setEm(item)}
                className={`w-9 h-9 rounded-lg text-base inline-flex items-center justify-center border transition-colors ${
                  em === item
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Narxi (so‘m)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="349000"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Eski narx (ixtiyoriy)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="420000"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Rasm havolasi (ixtiyoriy, https://)
            </label>
            <input
              type="url"
              value={img}
              onChange={(e) => setImg(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Tavsif
            </label>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Mahsulot xususiyatlari..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {saving ? 'Saqlanmoqda...' : initial ? 'Yangilash' : 'Qo‘shish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
