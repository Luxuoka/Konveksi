import { Link } from '@inertiajs/react';
import { AlertTriangle, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useEffect } from 'react';
import { STATUS_MAP } from '../lib/format';

export const cardCls = 'bg-white rounded-2xl border border-slate-200/80 shadow-xs';
export const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none transition';
export const btnPrimary =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 transition whitespace-nowrap';
export const btnSecondary =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300/40 disabled:opacity-60 transition whitespace-nowrap';
export const btnDanger =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500/30 disabled:opacity-60 transition whitespace-nowrap';
export const thCls = 'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap';
export const tdCls = 'px-4 py-3.5 text-sm text-slate-700 align-middle';

export function PageHeader({ title, subtitle, actions }) {
    return (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
            <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
                {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function StatCard({ label, value, sublabel, icon: Icon, tone = 'indigo', href }) {
    const tones = {
        indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
        emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
        amber: 'bg-amber-50 text-amber-600 ring-amber-100',
        rose: 'bg-rose-50 text-rose-600 ring-rose-100',
        sky: 'bg-sky-50 text-sky-600 ring-sky-100',
        violet: 'bg-violet-50 text-violet-600 ring-violet-100',
        slate: 'bg-slate-100 text-slate-600 ring-slate-200',
    };

    const content = (
        <div className={`${cardCls} p-5 transition ${href ? 'hover:border-indigo-200 hover:shadow-md' : ''}`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums truncate">
                        {value}
                    </p>
                    {sublabel && <p className="mt-1 text-xs text-slate-500 truncate">{sublabel}</p>}
                </div>
                {Icon && (
                    <div className={`shrink-0 rounded-xl p-2.5 ring-1 ${tones[tone] || tones.indigo}`}>
                        <Icon className="h-5 w-5" />
                    </div>
                )}
            </div>
        </div>
    );

    return href ? <Link href={href} className="block">{content}</Link> : content;
}

export function StatusBadge({ status, label }) {
    const info = STATUS_MAP[status] || {
        label: label || status || '-',
        cls: 'bg-slate-100 text-slate-700 ring-slate-200',
    };
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${info.cls}`}>
            {label || info.label}
        </span>
    );
}

export function FormField({ label, error, required, hint, children, className = '' }) {
    return (
        <div className={className}>
            {label && (
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            )}
            {children}
            {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
            {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
        </div>
    );
}

export function SearchInput({ value, onChange, placeholder = 'Cari data...', className = '' }) {
    return (
        <div className={`relative ${className}`}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`${inputCls} pl-9`}
            />
        </div>
    );
}

export function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
            {Icon && (
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Icon className="h-6 w-6" />
                </div>
            )}
            <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
            {description && <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export function Modal({ open, onClose, title, subtitle, size = 'lg', children }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    const sizes = {
        sm: 'max-w-md',
        md: 'max-w-xl',
        lg: 'max-w-2xl',
        xl: 'max-w-4xl',
        '2xl': 'max-w-5xl',
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
            <div className={`relative w-full ${sizes[size] || sizes.lg} max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden`}>
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">{title}</h3>
                        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <div className="overflow-y-auto px-6 py-5">{children}</div>
            </div>
        </div>
    );
}

export function ConfirmModal({ open, onClose, onConfirm, title = 'Konfirmasi Hapus', message, confirmText = 'Ya, Hapus', processing = false }) {
    return (
        <Modal open={open} onClose={onClose} title={title} size="sm">
            <div className="flex items-start gap-3">
                <div className="shrink-0 rounded-xl bg-rose-50 p-2.5 text-rose-600">
                    <AlertTriangle className="h-5 w-5" />
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
                <button type="button" onClick={onClose} className={btnSecondary} disabled={processing}>
                    Batal
                </button>
                <button type="button" onClick={onConfirm} className={btnDanger} disabled={processing}>
                    {processing ? 'Memproses...' : confirmText}
                </button>
            </div>
        </Modal>
    );
}

export function Pagination({ paginator }) {
    if (!paginator?.links || paginator.last_page <= 1) return null;

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 no-print">
            <p className="text-xs text-slate-500">
                Menampilkan <span className="font-semibold text-slate-700">{paginator.from || 0}</span>–
                <span className="font-semibold text-slate-700">{paginator.to || 0}</span> dari{' '}
                <span className="font-semibold text-slate-700">{paginator.total || 0}</span> data
            </p>
            <div className="flex items-center gap-1">
                {paginator.links.map((link, idx) => {
                    const isPrev = idx === 0;
                    const isNext = idx === paginator.links.length - 1;
                    const label = isPrev ? (
                        <ChevronLeft className="h-4 w-4" />
                    ) : isNext ? (
                        <ChevronRight className="h-4 w-4" />
                    ) : (
                        link.label
                    );

                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs text-slate-300"
                            >
                                {label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            preserveScroll
                            className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2.5 text-xs font-medium transition ${
                                link.active
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {label}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
