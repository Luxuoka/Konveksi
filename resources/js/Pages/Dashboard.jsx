import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Boxes,
    Clock,
    Factory,
    Plus,
    ShoppingBag,
    TrendingUp,
    Users,
    Wallet,
    Truck,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import AppLayout from '../Layouts/AppLayout';
import { cardCls, EmptyState, PageHeader, StatCard, StatusBadge, btnPrimary, btnSecondary, thCls, tdCls } from '../Components/UI';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';

export default function Dashboard({ stats, trend, pipeline, recentOrders, upcomingDeadlines, lowStockMaterials }) {
    const { auth } = usePage().props;
    const isFresh = stats.totalCustomers === 0 && stats.activeOrders === 0 && recentOrders.length === 0;

    return (
        <AppLayout>
            <Head title="Dasbor" />

            <PageHeader
                title={`Selamat datang, ${auth?.user?.name || 'Admin'}`}
                subtitle="Ringkasan operasional konveksi, produksi, gudang, dan keuangan hari ini."
                actions={
                    <>
                        <Link href="/master/customers" className={btnSecondary}>
                            <Users className="h-4 w-4" />
                            Pelanggan
                        </Link>
                        <Link href="/sales/orders/create" className={btnPrimary}>
                            <Plus className="h-4 w-4" />
                            Buat Pesanan
                        </Link>
                    </>
                }
            />

            {/* Onboarding guide when DB is empty */}
            {isFresh && (
                <div className="mb-6 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-500/15">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                        <div>
                            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">
                                Siap Digunakan
                            </span>
                            <h2 className="mt-2 text-lg font-bold">Database masih kosong — mulai siapkan data usaha Anda</h2>
                            <p className="mt-1 text-sm text-indigo-100 max-w-2xl">
                                Lengkapi profil perusahaan di Pengaturan, lalu tambahkan Master Data (Pelanggan, Material, Produk,
                                Jasa Printing, dan Size) sebelum membuat pesanan pertama.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                            <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition">
                                Pengaturan Usaha
                            </Link>
                            <Link href="/master/materials" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition">
                                Tambah Material
                            </Link>
                            <Link href="/master/sizes" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition">
                                Muat Size Standar <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
                <StatCard
                    label="Pesanan Aktif"
                    value={formatNumber(stats.activeOrders)}
                    sublabel={`${formatNumber(stats.totalCustomers)} pelanggan terdaftar`}
                    icon={ShoppingBag}
                    tone="indigo"
                    href="/sales/orders"
                />
                <StatCard
                    label="Pendapatan Bulan Ini"
                    value={formatRupiah(stats.monthlyRevenue)}
                    sublabel={`HPP bulan ini: ${formatRupiah(stats.monthlyCogs)}`}
                    icon={TrendingUp}
                    tone="emerald"
                    href="/finance/income"
                />
                <StatCard
                    label="Laba Bersih Bulan Ini"
                    value={formatRupiah(stats.monthlyProfit)}
                    sublabel="Pendapatan − HPP − Beban operasional"
                    icon={Wallet}
                    tone={stats.monthlyProfit >= 0 ? 'sky' : 'rose'}
                    href="/finance/profit-loss"
                />
                <StatCard
                    label="Piutang Belum Lunas (AR)"
                    value={formatRupiah(stats.receivables)}
                    sublabel="Total sisa tagihan pesanan aktif"
                    icon={AlertTriangle}
                    tone={stats.receivables > 0 ? 'amber' : 'slate'}
                    href="/finance/receivables"
                />
                <StatCard
                    label="WIP Produksi Aktif"
                    value={`${formatNumber(stats.wipQty)} pcs`}
                    sublabel={`${formatNumber(stats.pendingDeliveries)} pengiriman dalam proses`}
                    icon={Factory}
                    tone="violet"
                    href="/production"
                />
                <StatCard
                    label="Nilai Stok Material"
                    value={formatRupiah(stats.materialValue)}
                    sublabel="Total aset persediaan gudang bahan"
                    icon={Boxes}
                    tone="slate"
                    href="/warehouse/materials"
                />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-6">
                <div className={`${cardCls} xl:col-span-2 p-5`}>
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">Tren Keuangan 6 Bulan Terakhir</h3>
                            <p className="text-xs text-slate-500">Perbandingan pendapatan, biaya produksi/HPP, dan laba bersih</p>
                        </div>
                        <Link href="/finance/profit-loss" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            Lihat Laba Rugi →
                        </Link>
                    </div>
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <YAxis
                                    tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}jt` : v >= 1000 ? `${(v / 1000).toFixed(0)}rb` : v)}
                                    tick={{ fontSize: 11, fill: '#64748b' }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={48}
                                />
                                <Tooltip
                                    formatter={(val) => formatRupiah(val)}
                                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                                />
                                <Area type="monotone" dataKey="pendapatan" name="Pendapatan" stroke="#4f46e5" strokeWidth={2.5} fill="url(#gradRev)" />
                                <Area type="monotone" dataKey="hpp" name="HPP" stroke="#f59e0b" strokeWidth={2} fillOpacity={0} />
                                <Area type="monotone" dataKey="laba" name="Laba Bersih" stroke="#059669" strokeWidth={2.5} fill="url(#gradProfit)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className={`${cardCls} p-5`}>
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">Pipeline Produksi</h3>
                            <p className="text-xs text-slate-500">Order aktif per tahapan kerja</p>
                        </div>
                        <Link href="/production" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            Kelola →
                        </Link>
                    </div>
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={pipeline} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <YAxis dataKey="label" type="category" width={72} tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    formatter={(v, name) => [`${v} SPK`, 'Antrian']}
                                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                                />
                                <Bar dataKey="orders" fill="#4f46e5" radius={[0, 8, 8, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Bottom Tables */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                {/* Recent Orders */}
                <div className={`${cardCls} xl:col-span-2 overflow-hidden`}>
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <h3 className="text-sm font-bold text-slate-900">Pesanan Terbaru</h3>
                        <Link href="/sales/orders" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            Semua Pesanan →
                        </Link>
                    </div>
                    {recentOrders.length === 0 ? (
                        <EmptyState
                            icon={ShoppingBag}
                            title="Belum ada pesanan"
                            description="Buat pesanan sales pertama untuk memantau omzet dan alur produksi secara otomatis."
                            action={
                                <Link href="/sales/orders/create" className={btnPrimary}>
                                    <Plus className="h-4 w-4" /> Buat Pesanan Pertama
                                </Link>
                            }
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/70">
                                    <tr>
                                        <th className={thCls}>No. Order</th>
                                        <th className={thCls}>Pelanggan</th>
                                        <th className={thCls}>Deadline</th>
                                        <th className={thCls}>Total</th>
                                        <th className={thCls}>Status</th>
                                        <th className={thCls}>Bayar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {recentOrders.map((o) => (
                                        <tr key={o.id} className="hover:bg-slate-50/60 transition">
                                            <td className={tdCls}>
                                                <Link href={`/sales/orders/${o.id}`} className="font-semibold text-indigo-600 hover:underline">
                                                    {o.order_number}
                                                </Link>
                                            </td>
                                            <td className={tdCls}>{o.customer?.name || '-'}</td>
                                            <td className={`${tdCls} whitespace-nowrap text-slate-500`}>{formatDate(o.due_date)}</td>
                                            <td className={`${tdCls} font-semibold tabular-nums whitespace-nowrap`}>{formatRupiah(o.total_amount)}</td>
                                            <td className={tdCls}><StatusBadge status={o.status} /></td>
                                            <td className={tdCls}><StatusBadge status={o.payment_status} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Right column: Deadlines & Low stock */}
                <div className="space-y-5">
                    <div className={`${cardCls} overflow-hidden`}>
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-amber-500" />
                                <h3 className="text-sm font-bold text-slate-900">Deadline Terdekat</h3>
                            </div>
                            <Link href="/calendar" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                                Kalender →
                            </Link>
                        </div>
                        {upcomingDeadlines.length === 0 ? (
                            <p className="px-5 py-8 text-center text-xs text-slate-400">Tidak ada deadline pesanan aktif.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {upcomingDeadlines.map((d) => (
                                    <Link key={d.id} href={`/sales/orders/${d.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-800 truncate">{d.order_number}</p>
                                            <p className="text-xs text-slate-500 truncate">{d.customer?.name}</p>
                                        </div>
                                        <div className="text-right shrink-0 ml-3">
                                            <p className="text-xs font-semibold text-slate-700">{formatDate(d.due_date)}</p>
                                            <StatusBadge status={d.priority} />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className={`${cardCls} overflow-hidden`}>
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-rose-500" />
                                <h3 className="text-sm font-bold text-slate-900">Stok Material Menipis</h3>
                            </div>
                            <Link href="/warehouse/materials" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                                Gudang →
                            </Link>
                        </div>
                        {lowStockMaterials.length === 0 ? (
                            <p className="px-5 py-8 text-center text-xs text-slate-400">Semua stok material dalam kondisi aman.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {lowStockMaterials.map((m) => (
                                    <div key={m.id} className="flex items-center justify-between px-5 py-3">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-800 truncate">{m.name}</p>
                                            <p className="text-xs text-slate-500">{m.code} • Min: {formatNumber(m.min_stock)} {m.unit}</p>
                                        </div>
                                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200 tabular-nums">
                                            {formatNumber(m.current_stock)} {m.unit}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
