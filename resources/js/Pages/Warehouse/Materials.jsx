import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowDownToLine, Boxes, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import {
    btnPrimary,
    btnSecondary,
    cardCls,
    EmptyState,
    FormField,
    inputCls,
    Modal,
    PageHeader,
    Pagination,
    SearchInput,
    StatCard,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatNumber, formatRupiah, todayISO } from '../../lib/format';

export default function WarehouseMaterials({ materials, suppliers, summary, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'warehouse', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [stockFilter, setStockFilter] = useState(filters?.stockFilter || '');
    const [inModal, setInModal] = useState(false);
    const [adjModal, setAdjModal] = useState(null);

    const inForm = useForm({
        material_id: '',
        qty: '',
        unit_cost: '',
        supplier_id: '',
        mutation_date: todayISO(),
        reference_number: '',
        record_expense: true,
        payment_method: 'transfer',
        notes: '',
    });

    const adjForm = useForm({
        material_id: '',
        actual_stock: 0,
        mutation_date: todayISO(),
        notes: '',
    });

    const openStockIn = (m = null) => {
        inForm.setData({
            material_id: m?.id || '',
            qty: '',
            unit_cost: m?.unit_cost ?? '',
            supplier_id: m?.supplier_id || '',
            mutation_date: todayISO(),
            reference_number: '',
            record_expense: true,
            payment_method: 'transfer',
            notes: '',
        });
        setInModal(true);
    };

    const openAdjust = (m) => {
        adjForm.setData({
            material_id: m.id,
            actual_stock: m.current_stock,
            mutation_date: todayISO(),
            notes: 'Stock opname gudang',
        });
        setAdjModal(m);
    };

    return (
        <AppLayout>
            <Head title="Gudang — Stok Material" />
            <PageHeader
                title="Gudang — Stok Material"
                subtitle="Saldo bahan baku terkini, pembelian stok masuk, dan stock opname."
                actions={
                    canManage && (
                        <>
                            <Link href="/master/materials" className={btnSecondary}>Kelola Master Material</Link>
                            <button type="button" onClick={() => openStockIn()} className={btnPrimary}>
                                <ArrowDownToLine className="h-4 w-4" /> Stok Masuk / Pembelian
                            </button>
                        </>
                    )
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                <StatCard label="Total SKU Material" value={formatNumber(summary.totalSku)} icon={Boxes} tone="indigo" />
                <StatCard label="Nilai Persediaan" value={formatRupiah(summary.totalValue)} icon={Boxes} tone="emerald" />
                <StatCard label="Stok Menipis" value={formatNumber(summary.lowStock)} icon={Boxes} tone="amber" />
                <StatCard label="Stok Habis" value={formatNumber(summary.emptyStock)} icon={Boxes} tone="rose" />
            </div>

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/warehouse/materials', { search: v || undefined, stock_filter: stockFilter || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari material..."
                        className="flex-1"
                    />
                    <select
                        value={stockFilter}
                        onChange={(e) => {
                            setStockFilter(e.target.value);
                            router.get('/warehouse/materials', { search: search || undefined, stock_filter: e.target.value || undefined }, { preserveState: true, replace: true });
                        }}
                        className={`${inputCls} sm:w-44`}
                    >
                        <option value="">Semua Status Stok</option>
                        <option value="low">Stok Menipis</option>
                        <option value="empty">Stok Habis</option>
                    </select>
                </div>

                {materials.data.length === 0 ? (
                    <EmptyState
                        icon={Boxes}
                        title="Belum ada material di gudang"
                        description="Tambahkan daftar material di Master Data terlebih dahulu sebelum mencatat stok masuk."
                        action={<Link href="/master/materials" className={btnPrimary}>Buka Master Material</Link>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Kode</th>
                                        <th className={thCls}>Material</th>
                                        <th className={thCls}>Stok Saat Ini</th>
                                        <th className={thCls}>Min. Stok</th>
                                        <th className={thCls}>HPP Rata-rata</th>
                                        <th className={thCls}>Nilai Stok</th>
                                        <th className={thCls}>Status</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {materials.data.map((m) => {
                                        const stock = Number(m.current_stock);
                                        const min = Number(m.min_stock);
                                        const statusLabel = stock <= 0 ? 'Habis' : min > 0 && stock <= min ? 'Menipis' : 'Aman';
                                        const statusCls = stock <= 0 ? 'bg-rose-50 text-rose-700 ring-rose-200' : min > 0 && stock <= min ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200';
                                        return (
                                            <tr key={m.id} className="hover:bg-slate-50/60">
                                                <td className={`${tdCls} font-mono text-xs text-slate-500`}>{m.code}</td>
                                                <td className={tdCls}>
                                                    <p className="font-semibold text-slate-900">{m.name}</p>
                                                    <p className="text-xs text-slate-400">{m.category} {m.rack_location && `• ${m.rack_location}`}</p>
                                                </td>
                                                <td className={`${tdCls} font-bold tabular-nums`}>{formatNumber(stock)} {m.unit}</td>
                                                <td className={`${tdCls} tabular-nums text-slate-500`}>{formatNumber(min)} {m.unit}</td>
                                                <td className={`${tdCls} tabular-nums`}>{formatRupiah(m.unit_cost)}</td>
                                                <td className={`${tdCls} font-semibold tabular-nums`}>{formatRupiah(stock * Number(m.unit_cost))}</td>
                                                <td className={tdCls}>
                                                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusCls}`}>
                                                        {statusLabel}
                                                    </span>
                                                </td>
                                                {canManage && (
                                                    <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                        <button type="button" onClick={() => openStockIn(m)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 mr-1">
                                                            + Masuk
                                                        </button>
                                                        <button type="button" onClick={() => openAdjust(m)} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">
                                                            <SlidersHorizontal className="h-3 w-3" /> Opname
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={materials} />
                    </>
                )}
            </div>

            <Modal open={inModal} onClose={() => setInModal(false)} title="Stok Masuk / Pembelian Material" size="md">
                <form onSubmit={(e) => { e.preventDefault(); inForm.post('/warehouse/materials/stock-in', { onSuccess: () => setInModal(false) }); }} className="space-y-4">
                    <FormField label="Material" required error={inForm.errors.material_id}>
                        <select className={inputCls} value={inForm.data.material_id} onChange={(e) => {
                            const m = materials.data.find((x) => String(x.id) === e.target.value);
                            inForm.setData({ ...inForm.data, material_id: e.target.value, unit_cost: m?.unit_cost ?? inForm.data.unit_cost });
                        }}>
                            <option value="">— Pilih Material —</option>
                            {materials.data.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}
                        </select>
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Jumlah Masuk" required>
                            <input type="number" step="0.01" min="0.01" className={inputCls} value={inForm.data.qty} onChange={(e) => inForm.setData('qty', e.target.value)} />
                        </FormField>
                        <FormField label="Harga Beli / Satuan (Rp)" required>
                            <input type="number" min="0" className={inputCls} value={inForm.data.unit_cost} onChange={(e) => inForm.setData('unit_cost', e.target.value)} />
                        </FormField>
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={inForm.data.mutation_date} onChange={(e) => inForm.setData('mutation_date', e.target.value)} />
                        </FormField>
                        <FormField label="Supplier">
                            <select className={inputCls} value={inForm.data.supplier_id} onChange={(e) => inForm.setData('supplier_id', e.target.value)}>
                                <option value="">— Opsional —</option>
                                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </FormField>
                    </div>
                    <FormField label="No. Nota / PO Supplier">
                        <input className={inputCls} value={inForm.data.reference_number} onChange={(e) => inForm.setData('reference_number', e.target.value)} />
                    </FormField>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input type="checkbox" checked={inForm.data.record_expense} onChange={(e) => inForm.setData('record_expense', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                        Catat otomatis sebagai arus kas keluar (Pembelian Material) di Keuangan
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setInModal(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={inForm.processing} className={btnPrimary}>Simpan Stok Masuk</button>
                    </div>
                </form>
            </Modal>

            <Modal open={Boolean(adjModal)} onClose={() => setAdjModal(null)} title={`Stock Opname — ${adjModal?.name}`} size="sm">
                <form onSubmit={(e) => { e.preventDefault(); adjForm.post('/warehouse/materials/adjust', { onSuccess: () => setAdjModal(null) }); }} className="space-y-4">
                    <p className="text-xs text-slate-500">Stok sistem saat ini: <strong>{formatNumber(adjModal?.current_stock)} {adjModal?.unit}</strong></p>
                    <FormField label={`Stok Fisik Aktual (${adjModal?.unit})`} required>
                        <input type="number" step="0.01" min="0" className={inputCls} value={adjForm.data.actual_stock} onChange={(e) => adjForm.setData('actual_stock', e.target.value)} />
                    </FormField>
                    <FormField label="Tanggal" required>
                        <input type="date" className={inputCls} value={adjForm.data.mutation_date} onChange={(e) => adjForm.setData('mutation_date', e.target.value)} />
                    </FormField>
                    <FormField label="Alasan Penyesuaian" required>
                        <input className={inputCls} value={adjForm.data.notes} onChange={(e) => adjForm.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setAdjModal(null)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={adjForm.processing} className={btnPrimary}>Simpan Opname</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
