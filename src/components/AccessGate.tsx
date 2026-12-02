import { Check, Copy, Lock, RefreshCw, ShieldAlert, Sun, Moon, Webhook } from 'lucide-react';
import { useState } from 'react';
import { activateWebhook } from '../lib/api.ts';
import type { PublicHealthInfo } from '../types.ts';

interface AccessGateProps {
  loading: boolean;
  error: string;
  rejectedTelegramId: number | null;
  rejectedName: string | null;
  health: PublicHealthInfo | null;
  dark: boolean;
  onToggleTheme: () => void;
  onRetry: () => void;
}

export function AccessGate({
  loading,
  error,
  rejectedTelegramId,
  rejectedName,
  health,
  dark,
  onToggleTheme,
  onRetry,
}: AccessGateProps) {
  const [copiedKey, setCopiedKey] = useState<'app' | 'hook' | null>(null);
  const [activatingHook, setActivatingHook] = useState(false);
  const [hookFeedback, setHookFeedback] = useState('');
  const [hookError, setHookError] = useState('');

  const webAppUrl = health?.webAppUrl || 'https://uzunited-panel.vercel.app';
  const webhookUrl = health?.webhookUrl || 'https://uzunited-panel.vercel.app/api/telegram/webhook';
  const admins = health?.allowedAdmins || [
    { id: 7786233288, label: 'Afzalbek' },
    { id: 5830891629, label: 'Ozodbek' },
  ];

  async function copyText(text: string, key: 'app' | 'hook') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }

  async function handleActivateWebhook() {
    setActivatingHook(true);
    setHookFeedback('');
    setHookError('');
    try {
      await activateWebhook();
      setHookFeedback('Bot webhooki va Menyu tugmasi muvaffaqiyatli ulandi');
    } catch (err) {
      setHookError(err instanceof Error ? err.message : 'Webhook ulab bo‘lmadi');
    } finally {
      setActivatingHook(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <span className="text-base font-bold tracking-tight whitespace-nowrap shrink-0">
            UzMyShop Admin
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Mavzuni almashtirish"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-5">
              {rejectedTelegramId ? <ShieldAlert className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              {loading
                ? 'Telegram sessiyasi tekshirilmoqda'
                : rejectedTelegramId
                  ? 'Kirish huquqi berilmagan'
                  : 'Faqat Telegram Mini App orqali kiriladi'}
            </h1>

            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {loading
                ? 'Telegram WebApp kriptografik imzosi va administrator ID raqami serverda tekshirilmoqda.'
                : error ||
                  'Ushbu boshqaruv paneli faqat ruxsat etilgan Telegram administratorlari uchun mo‘ljallangan va oddiy brauzerdan ochilmaydi.'}
            </p>

            {rejectedTelegramId !== null && (
              <div className="mt-5 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-sm">
                <div className="font-semibold text-red-700 dark:text-red-300">
                  Aniqlangan hisob: {rejectedName || 'Noma’lum foydalanuvchi'}
                </div>
                <div className="mt-1 font-mono tabular-nums text-xs text-red-600 dark:text-red-400">
                  Telegram ID: {rejectedTelegramId}
                </div>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ruxsat etilgan administratorlar
              </h2>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {admins.map((admin) => (
                  <div
                    key={admin.id}
                    className="px-4 py-3 flex items-center justify-between text-sm bg-slate-50/60 dark:bg-slate-900"
                  >
                    <span className="font-medium">{admin.label}</span>
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      ID: {admin.id}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onRetry}
                disabled={loading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Qayta tekshirish
              </button>
            </div>
          </section>

          <aside className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold">Vercel va Telegram Bot sozlamalari</h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Botni Vercel domeniga webhook orqali ulash uchun quyidagi manzillardan foydalaning.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Mini App domeni
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <code className="text-xs font-mono truncate flex-1">{webAppUrl}</code>
                  <button
                    type="button"
                    onClick={() => copyText(webAppUrl, 'app')}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    aria-label="Domenni nusxalash"
                  >
                    {copiedKey === 'app' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Telegram Webhook manzili
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <code className="text-xs font-mono truncate flex-1">{webhookUrl}</code>
                  <button
                    type="button"
                    onClick={() => copyText(webhookUrl, 'hook')}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    aria-label="Webhook manzilini nusxalash"
                  >
                    {copiedKey === 'hook' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
              <div className="flex items-center justify-between">
                <span>Bot token holati</span>
                <span className="font-medium text-slate-900 dark:text-slate-200">
                  {health?.botConfigured ? 'Ulangan' : 'Kutilmoqda (Env)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>UzMyShopser backend</span>
                <span className="font-medium text-slate-900 dark:text-slate-200">
                  {health?.backendConfigured ? 'Ulangan' : 'Sozlanmagan'}
                </span>
              </div>
            </div>

            {hookFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
                {hookFeedback}
              </div>
            )}

            {hookError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {hookError}
              </div>
            )}

            <button
              type="button"
              onClick={handleActivateWebhook}
              disabled={activatingHook || !health?.botConfigured}
              className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-50 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Webhook className="w-4 h-4" />
              {activatingHook ? 'Ulanmoqda...' : 'Bot webhookini faollashtirish'}
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}
