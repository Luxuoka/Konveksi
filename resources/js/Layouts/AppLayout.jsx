import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    Boxes,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    Database,
    Factory,
    LayoutDashboard,
    LogOut,
    Menu,
    PackageCheck,
    Settings,
    ShoppingBag,
    Truck,
    Wallet,
    X,
    AlertCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { can } from '../lib/format';

const NAV_GROUPS = [
    {
        id: 'dashboard',
        label: 'Dasbor',
        icon: LayoutDashboard,
        href: '/',
        module: 'dashboard',
    },
    {
        id: 'master',
        label: 'Master Data',
        icon: Database,
        module: 'master',
        children: [
            { label: 'Pelanggan', href: '/master/customers' },
            { label: 'Produk', href: '/master/products' },
            { label: 'Material', href: '/master/materials' },
            { label: 'Jasa Printing', href: '/master/printing-services' },
            { label: 'Size', href: '/master/sizes' },
            { label: 'Supplier', href: '/master/suppliers' },
            { label: 'Karyawan', href: '/master/employees' },
            { label: 'User & Role', href: '/master/users-roles' },
        ],
    },
    {
        id: 'sales',
        label: 'Sales',
        icon: ShoppingBag,
        module: 'sales',
        children: [
            { label: 'Pesanan', href: '/sales/orders' },
            { label: 'Mockup / Lampiran', href: '/sales/mockups' },
            { label: 'Payment / DP', href: '/sales/payments' },
            { label: 'Pelanggan', href: '/sales/customers' },
        ],
    },
    {
        id: 'production',
        label: 'Produksi',
        icon: Factory,
        module: 'production',
        badgeKey: 'activeProduction',
        children: [
            { label: 'Order Aktif', href: '/production' },
            { label: 'Printing', href: '/production/stage/printing' },
            { label: 'Press', href: '/production/stage/press' },
            { label: 'Cutting', href: '/production/stage/cutting' },
            { label: 'Sewing', href: '/production/stage/sewing' },
            { label: 'Finishing', href: '/production/stage/finishing' },
            { label: 'QC', href: '/production/stage/qc' },
            { label: 'Rework', href: '/production/stage/rework' },
        ],
    },
    {
        id: 'warehouse',
        label: 'Gudang',
        icon: Boxes,
        module: 'warehouse',
        badgeKey: 'lowStock',
        children: [
            { label: 'Stok Material', href: '/warehouse/materials' },
            { label: 'Pemakaian Material', href: '/warehouse/usages' },
            { label: 'Finished Goods', href: '/warehouse/finished-goods' },
            { label: 'Mutasi Stok', href: '/warehouse/mutations' },
        ],
    },
    {
        id: 'packing',
        label: 'Packing',
        icon: PackageCheck,
        href: '/packing',
        module: 'packing',
    },
    {
        id: 'shipping',
        label: 'Pengiriman',
        icon: Truck,
        module: 'shipping',
        children: [
            { label: 'Delivery Order', href: '/shipping/delivery-orders' },
            { label: 'Surat Jalan', href: '/shipping/surat-jalan' },
            { label: 'Delivery Tracking', href: '/shipping/tracking' },
        ],
    },
    {
        id: 'finance',
        label: 'Keuangan',
        icon: Wallet,
        module: 'finance',
        badgeKey: 'unpaidOrders',
        children: [
            { label: 'Income', href: '/finance/income' },
            { label: 'Account Receivable', href: '/finance/receivables' },
            { label: 'Biaya Produksi / HPP', href: '/finance/cogs' },
            { label: 'Payment', href: '/finance/payments' },
            { label: 'Profit & Loss', href: '/finance/profit-loss' },
        ],
    },
    {
        id: 'reports',
        label: 'Laporan',
        icon: BarChart3,
        href: '/reports',
        module: 'reports',
    },
    {
        id: 'calendar',
        label: 'Kalender',
        icon: CalendarDays,
        href: '/calendar',
        module: 'calendar',
    },
    {
        id: 'settings',
        label: 'Pengaturan',
        icon: Settings,
        href: '/settings',
        module: 'settings',
    },
];

function isPathActive(currentPath, href) {
    if (href === '/') return currentPath === '/';
    if (href === '/production') return currentPath === '/production';
    return currentPath === href || currentPath.startsWith(`${href}/`);
}

function getGroupActive(currentPath, item) {
    if (item.href) return isPathActive(currentPath, item.href);
    return item.children?.some((c) => isPathActive(currentPath, c.href));
}

export default function AppLayout({ children }) {
    const { url, props } = usePage();
    const { auth, appSettings, badges, flash } = props;
    const currentPath = url.split('?')[0];
    const user = auth?.user;

    const [mobileOpen, setMobileOpen] = useState(false);
    const [toast, setToast] = useState(null);
    const [openGroups, setOpenGroups] = useState(() => {
        const init = {};
        NAV_GROUPS.forEach((g) => {
            if (g.children && getGroupActive(currentPath, g)) {
                init[g.id] = true;
            }
        });
        return init;
    });

    useEffect(() => {
        setOpenGroups((prev) => {
            const next = { ...prev };
            NAV_GROUPS.forEach((g) => {
                if (g.children && getGroupActive(currentPath, g)) {
                    next[g.id] = true;
                }
            });
            return next;
        });
        setMobileOpen(false);
    }, [currentPath]);

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success });
            const t = setTimeout(() => setToast(null), 4000);
            return () => clearTimeout(t);
        }
        if (flash?.error) {
            setToast({ type: 'error', message: flash.error });
            const t = setTimeout(() => setToast(null), 5000);
            return () => clearTimeout(t);
        }
    }, [flash?.success, flash?.error]);

    const toggleGroup = (id) => {
        setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleLogout = () => {
        router.post('/logout');
    };

    const visibleNav = NAV_GROUPS.filter((g) => can(user, g.module, 'view'));
    const totalAlerts = (badges?.lowStock || 0) + (badges?.unpaidOrders || 0);

    const todayLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    const sidebarContent = (
        <div className="flex h-full flex-col bg-slate-950 text-slate-300">
            {/* Brand */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
                <Link href="/" className="flex items-center gap-3 min-w-0">
                    {appSettings?.company_logo ? (
                        <img
                            src={`/storage/${appSettings.company_logo}`}
                            alt={appSettings.company_name}
                            className="h-9 w-9 rounded-xl object-cover bg-white"
                        />
                    ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
                            <Factory className="h-5 w-5" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white leading-tight">
                            {appSettings?.company_name || 'KonveksiPro'}
                        </p>
                        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-indigo-300/80">
                            ERP Konveksi
                        </p>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Menu */}
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 sidebar-scroll">
                {visibleNav.map((item) => {
                    const Icon = item.icon;
                    const active = getGroupActive(currentPath, item);
                    const badgeVal = item.badgeKey ? badges?.[item.badgeKey] || 0 : 0;

                    if (item.href) {
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                                    active
                                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                                }`}
                            >
                                <span className="flex items-center gap-3 min-w-0">
                                    <Icon className="h-4.5 w-4.5 shrink-0 opacity-90" />
                                    <span className="truncate">{item.label}</span>
                                </span>
                            </Link>
                        );
                    }

                    const isOpen = Boolean(openGroups[item.id]);

                    return (
                        <div key={item.id}>
                            <button
                                type="button"
                                onClick={() => toggleGroup(item.id)}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                                    active
                                        ? 'bg-white/10 text-white'
                                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                                }`}
                            >
                                <span className="flex items-center gap-3 min-w-0">
                                    <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? 'text-indigo-400' : 'opacity-80'}`} />
                                    <span className="truncate">{item.label}</span>
                                </span>
                                <span className="flex items-center gap-1.5 shrink-0">
                                    {badgeVal > 0 && (
                                        <span className="rounded-full bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300 tabular-nums">
                                            {badgeVal}
                                        </span>
                                    )}
                                    <ChevronDown
                                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                                            isOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </span>
                            </button>
                            {isOpen && (
                                <div className="mt-1 ml-5 border-l border-white/10 pl-3 space-y-0.5">
                                    {item.children.map((sub) => {
                                        const subActive = isPathActive(currentPath, sub.href);
                                        return (
                                            <Link
                                                key={sub.href}
                                                href={sub.href}
                                                className={`block rounded-lg px-2.5 py-1.5 text-[13px] transition ${
                                                    subActive
                                                        ? 'bg-indigo-600/90 font-semibold text-white'
                                                        : 'text-slate-400 hover:bg-white/8 hover:text-white'
                                                }`}
                                            >
                                                {sub.label}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </nav>

            {/* User & Logout (Item 12: Keluar) */}
            <div className="shrink-0 border-t border-white/10 p-3 space-y-2">
                <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/25 text-xs font-bold text-indigo-300 uppercase">
                        {(user?.name || 'A').slice(0, 2)}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{user?.role?.name || 'User'}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition"
                >
                    <LogOut className="h-4.5 w-4.5" />
                    <span>Keluar</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block no-print">
                {sidebarContent}
            </aside>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 lg:hidden no-print">
                    <div
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside className="relative h-full w-64 shadow-2xl">{sidebarContent}</aside>
                </div>
            )}

            {/* Main area */}
            <div className="lg:pl-64 flex min-h-screen flex-col">
                {/* Top Header */}
                <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 backdrop-blur-md px-4 sm:px-6 no-print">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <div className="hidden sm:block">
                            <p className="text-xs font-medium text-slate-500">{todayLabel}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        {badges?.lowStock > 0 && can(user, 'warehouse') && (
                            <Link
                                href="/warehouse/materials?stock_filter=low"
                                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 hover:bg-amber-100 transition"
                            >
                                <Bell className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Stok Menipis:</span> {badges.lowStock}
                            </Link>
                        )}
                        {totalAlerts === 0 && (
                            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Sistem Aktif
                            </span>
                        )}
                        <Link
                            href="/settings"
                            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition"
                        >
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white uppercase">
                                {(user?.name || 'A').slice(0, 1)}
                            </div>
                            <span className="hidden md:inline text-xs font-semibold text-slate-700">{user?.name}</span>
                        </Link>
                    </div>
                </header>

                {/* Toast Flash */}
                {toast && (
                    <div className="fixed bottom-5 right-5 z-50 no-print">
                        <div
                            className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-xl border ${
                                toast.type === 'success'
                                    ? 'bg-emerald-600 text-white border-emerald-500'
                                    : 'bg-rose-600 text-white border-rose-500'
                            }`}
                        >
                            {toast.type === 'success' ? (
                                <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                            ) : (
                                <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                            )}
                            <span>{toast.message}</span>
                            <button
                                type="button"
                                onClick={() => setToast(null)}
                                className="ml-2 rounded p-0.5 hover:bg-white/20"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}

                <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
