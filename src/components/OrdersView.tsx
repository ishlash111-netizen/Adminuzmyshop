import { CheckCircle2, Clock, Search, RefreshCw } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type { ShopOrder } from '../types.ts';

interface OrdersViewProps {
  orders: ShopOrder[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onLookupOrder: (id: string, token?: string) => Promise<ShopOrder>;
  onConfirmOrder: (id: string | number, payload: { token?: string; amount?: number; status?: string }) => Promise<void>;
}

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function getStatusLabel(status?: string): { text: string; tone: string } {
  const s = (status || 'pending').toLowerCase();
  if (s === 'paid' || s === 'completed') {
    return { text: 'To‘langan', tone: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (s === 'sms-confirmed' || s === 'confirmed') {
    return { text: 'Tasdiqlangan', tone: 'text-blue-600 dark:text-blue-400' };
  }
  return { text: 'Kutilmoqda', tone: 'text-amber-600 dark:text-amber-400' };
}

export function OrdersView({
  orders,
  loading,
  onRefresh,
  onLookupOrder,
  onConfirmOrder,
}: OrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'sms-confirmed' | 'paid'>('all');
  const [lookupId, setLookupId] = useState('');
  const [lookupToken, setLookupToken] = useState('');
  const [lookupResult, setLookupResult] = useState<ShopOrder | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const list = [...orders].reverse();
    if (statusFilter === 'all') return list;
    return list.filter((o) => {
      const s = (o.status || 'pending').toLowerCase();
      if (statusFilter === 'paid') return s === 'paid' || s === 'completed';
      if (statusFilter === 'sms-confirmed') return s === 'sms-confirmed' || s === 'confirmed';
      return s !== 'paid' && s !== 'completed' && s !== 'sms-confirmed' && s !== 'confirmed';
    });
  }, [orders, statusFilter]);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!lookupId.trim()) return;
    setLookingUp(true);
    try {
      const found = await onLookupOrder(lookupId.trim(), lookupToken.trim() || undefined);
      setLookupResult(found);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Buyurtma topilmadi');
    } finally {
      setLookingUp(false);
    }
  }

  async function handleConfirm(order: ShopOrder) {
    const idStr = String(order.id);
    setConfirmingId(idStr);
    try {
      await onConfirmOrder(order.id, {
        token: order.token || lookupToken.trim() || undefined,
        amount: Number(order.amount ?? order.total ?? 0) || undefined,
        status: 'paid',
      });
      if (lookupResult && String(lookupResult.id) === idStr) {
        setLookupResult({ ...lookupResult, status: 'paid' });
      }
    } finally {
      setConfirmingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              ['all', 'Barchasi'],
              ['pending', 'Kutilmoqda'],
              ['sms-confirmed', 'Tasdiqlangan'],
              ['paid', 'To‘langan'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val as 'all' | 'pending' | 'sms-confirmed' | 'paid')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === val
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </button>
        </div>

        <form onSubmit={handleLookup} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Buyurtma ID bo‘yicha tekshirish"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            value={lookupToken}
            onChange={(e) => setLookupToken(e.target.value)}
            placeholder="Token (ixtiyoriy)"
            className="sm:w-48 min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={lookingUp}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            {lookingUp ? 'Qidirilmoqda...' : 'Tekshirish'}
          </button>
        </form>

        {lookupError && (
          <div className="text-xs text-red-600 dark:text-red-400">{lookupError}</div>
        )}

        {lookupResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold font-mono tabular-nums">
                Buyurtma #{String(lookupResult.id)} · {getStatusLabel(lookupResult.status).text}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {lookupResult.phone || 'Telefon yo‘q'} · Summa: {fmt(Number(lookupResult.amount ?? lookupResult.total ?? 0))} so‘m
              </div>
            </div>
            {getStatusLabel(lookupResult.status).text !== 'To‘langan' && (
              <button
                type="button"
                disabled={confirmingId === String(lookupResult.id)}
                onClick={() => handleConfirm(lookupResult)}
                className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                To‘lovni tasdiqlash
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm font-medium">Buyurtmalar topilmadi</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Yangi buyurtmalar tushganda shu yerda ko‘rinadi yoki yuqoridagi ID qidiruvidan foydalaning.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((o) => {
            const st = getStatusLabel(o.status);
            const isPaid = st.text === 'To‘langan';
            const amount = Number(o.amount ?? o.total ?? 0);
            return (
              <div key={String(o.id)} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-bold font-mono tabular-nums">#{String(o.id)}</span>
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${st.tone}`}>
                      {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {st.text}
                    </span>
                    {o.date && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">{o.date}</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {o.phone || 'Telefon kiritilmagan'}
                    {o.pointId ? ` · BTS Punkt #${String(o.pointId)}` : ''}
                  </div>
                  {Array.isArray(o.items) && o.items.length > 0 && (
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      {o.items
                        .map((item) => `${item.name || item.n || `ID ${item.id}`} ×${item.qty || item.q || 1}`)
                        .join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-sm font-bold font-mono tabular-nums whitespace-nowrap">
                    {fmt(amount)} so‘m
                  </div>
                  {!isPaid && (
                    <button
                      type="button"
                      disabled={confirmingId === String(o.id)}
                      onClick={() => handleConfirm(o)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {confirmingId === String(o.id) ? 'Saqlanmoqda...' : 'Tasdiqlash'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
