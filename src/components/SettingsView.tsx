import { Check, Copy, Globe, RefreshCw, ShieldCheck, Webhook } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AdminConfigInfo, AdminUser, TelegramWebhookStatus } from '../types.ts';

interface SettingsViewProps {
  admin: AdminUser;
  config: AdminConfigInfo | null;
  webhookStatus: TelegramWebhookStatus | null;
  loadingWebhook: boolean;
  onSaveBackend: (payload: { backendUrl: string; adminKey: string }) => Promise<void>;
  onRefreshWebhook: () => Promise<void>;
  onSetWebhook: (webhookUrl: string) => Promise<void>;
}

export function SettingsView({
  admin,
  config,
  webhookStatus,
  loadingWebhook,
  onSaveBackend,
  onRefreshWebhook,
  onSetWebhook,
}: SettingsViewProps) {
  const [backendUrl, setBackendUrl] = useState(config?.backendUrl || '');
  const [adminKey, setAdminKey] = useState('');
  const [webhookUrl, setWebhookUrl] = useState(
    config?.webhookUrl || 'https://uzunited-panel.vercel.app/api/telegram/webhook',
  );
  const [savingBackend, setSavingBackend] = useState(false);
  const [settingHook, setSettingHook] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleBackendSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    setSavingBackend(true);
    try {
      await onSaveBackend({ backendUrl: backendUrl.trim(), adminKey: adminKey.trim() });
      setAdminKey('');
      setMessage('UzMyShopser backend sozlamalari saqlandi va ma’lumotlar yangilandi');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backend sozlamalarini saqlashda xatolik');
    } finally {
      setSavingBackend(false);
    }
  }

  async function handleSetWebhook() {
    setMessage('');
    setError('');
    setSettingHook(true);
    try {
      await onSetWebhook(webhookUrl.trim());
      setMessage('Telegram Webhook va Menyu tugmasi muvaffaqiyatli ulandi');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Webhook o‘rnatishda xatolik');
    } finally {
      setSettingHook(false);
    }
  }

  async function copyWebhook() {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="space-y-6">
      {(message || error) && (
        <div
          className={`p-4 rounded-2xl border text-sm ${
            error
              ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {error || message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">UzMyShopser Backend Ulanishi</h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Mahsulotlar, buyurtmalar va BTS Cargo punktlari bilan sinxronizatsiya.
              </p>
            </div>
          </div>

          <form onSubmit={handleBackendSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Backend Server Manzili
              </label>
              <input
                type="url"
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                placeholder="https://your-uzmyshopser-server.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                X-Admin-Key ({config?.hasAdminKey ? 'o‘rnatilgan, yangilash uchun kiriting' : 'kiritilmagan'})
              </label>
              <input
                type="password"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                placeholder="Admin maxfiy kaliti"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingBackend}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {savingBackend ? 'Tekshirilmoqda...' : 'Saqlash va ulash'}
            </button>
          </form>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Webhook className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">Telegram Bot Webhook (Vercel)</h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Botni <span className="font-mono">uzunited-panel.vercel.app</span> domeniga ulash.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshWebhook}
              disabled={loadingWebhook}
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Webhook holatini yangilash"
            >
              <RefreshCw className={`w-4 h-4 ${loadingWebhook ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Webhook URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={copyWebhook}
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Nusxalash"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {webhookStatus && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Bot</span>
                  <span className="font-semibold">
                    {webhookStatus.bot?.username ? `@${webhookStatus.bot.username}` : 'Aniqlanmadi'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Faol webhook</span>
                  <span className="font-mono truncate max-w-[220px]">
                    {webhookStatus.webhook?.url || 'O‘rnatilmagan'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Kutilayotgan xabarlar</span>
                  <span className="font-mono tabular-nums">
                    {webhookStatus.webhook?.pending_update_count ?? 0}
                  </span>
                </div>
                {webhookStatus.webhook?.last_error_message && (
                  <div className="text-red-600 dark:text-red-400 pt-1">
                    So‘nggi xato: {webhookStatus.webhook.last_error_message}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={settingHook}
              onClick={handleSetWebhook}
              className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              {settingHook ? 'Ulanmoqda...' : 'Webhook va Menyu tugmasini ulash'}
            </button>
          </div>
        </section>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-bold">Ruxsat etilgan Telegram Administratorlar</h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {(config?.allowedAdmins || [
            { id: 7786233288, label: 'Afzalbek' },
            { id: 5830891629, label: 'Ozodbek' },
          ]).map((item) => (
            <div key={item.id} className="px-4 py-3 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold">{item.label}</span>
                {item.id === admin.id && (
                  <span className="ml-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
                    · Joriy sessiya
                  </span>
                )}
              </div>
              <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                ID: {item.id}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
