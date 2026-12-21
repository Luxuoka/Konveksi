import { Head, router } from '@inertiajs/react';
import { ArrowLeftRight, Download } from 'lucide-react';
import { useState } from 'react';
import { btnSecondary, cardCls, EmptyState, inputCls, PageHeader, Pagination, StatusBadge, tdCls, thCls } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { formatDate, formatNumber } from '../../lib/format';

export default function WarehouseMutations({ mutations, filters }) {
    const [itemType, setItemType] = useState(filters?.itemType || '');
    const [direction, setDirection] = useState(filters?.direction || '');
    const [from, setFrom] = useState(filters?.from || '');
    const [to, setTo] = useState(filters?.to || '');

    const apply = (next) => {
        router.get('/warehouse/mutations', {
            item_type: next.itemType || undefined,
            direction: next.direction || undefined,
            from: next.from || undefined,
            to: next.to || undefined,
        }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout>
            <Head title="Gudang — Mutasi Stok" />
            <PageHeader
                title="Gudang — Mutasi Stok"
                subtitle="Buku besar riwayat keluar-masuk material dan barang jadi secara lengkap."
                actions={
                    <a href={`/reports/export?tab=warehouse&from=${from || '2020-01-01'}&to=${to || '2035-12-31'}`} className={btnSecondary}>
                        <Download className="h-4 w-4" /> Export CSV
                    </a>
                }
            />

            <div className={cardCls}>
                <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
                    <select value={itemType} onChange={(e) => { setItemType(e.target.value); apply({ itemType: e.target.value, direction, from, to }); }} className={`${inputCls} w-44`}>
                        <option value="">Semua Tipe Item</option>
                        <option value="material">Material</option>
                        <option value="finished_good">Finished Goods</option>
                    </select>
                    <select value={direction} onChange={(e) => { setDirection(e.target.value); apply({ itemType, direction: e.target.value, from, to }); }} className={`${inputCls} w-40`}>
                        <option value="">Semua Arah</option>
                        <option value="in">Masuk</option>
                        <option value="out">Keluar</option>
                        <option value="adjustment">Opname</option>
                    </select>
                    <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); apply({ itemType, direction, from: e.target.value, to }); }} className={`${inputCls} w-40`} />
                    <input type="date" value={to} onChange={(e) => { setTo(e.target.value); apply({ itemType, direction, from, to: e.target.value }); }} className={`${inputCls} w-40`} />
                </div>

                {mutations.data.length === 0 ? (
                    <EmptyState icon={ArrowLeftRight} title="Belum ada mutasi stok" description="Seluruh pergerakan stok masuk, pemakaian, opname, dan hasil QC akan tercatat otomatis di sini." />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Mutasi</th>
                                        <th className={thCls}>Tanggal</th>
                                        <th className={thCls}>Item</th>
                                        <th className={thCls}>Arah / Alasan</th>
                                        <th className={thCls}>Sebelum</th>
                                        <th className={thCls}>Perubahan</th>
                                        <th className={thCls}>Sesudah</th>
                                        <th className={thCls}>Referensi / Catatan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {mutations.data.map((m) => (
                                        <tr key={m.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs text-slate-600`}>{m.mutation_number}</td>
                                            <td className={`${tdCls} whitespace-nowrap`}>{formatDate(m.mutation_date)}</td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{m.material?.name || m.finished_good?.item_name || '-'}</p>
                                                <p className="text-[11px] text-slate-400 uppercase">{m.item_type === 'material' ? 'Material' : 'Barang Jadi'}</p>
                                            </td>
                                            <td className={tdCls}>
                                                <StatusBadge status={m.direction} />
                                                <span className="ml-2 text-xs text-slate-500 capitalize">{m.reason}</span>
                                            </td>
                                            <td className={`${tdCls} tabular-nums text-slate-500`}>{formatNumber(m.qty_before)}</td>
                                            <td className={`${tdCls} tabular-nums font-bold ${Number(m.qty_change) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                {Number(m.qty_change) > 0 ? '+' : ''}{formatNumber(m.qty_change)}
                                            </td>
                                            <td className={`${tdCls} tabular-nums font-semibold`}>{formatNumber(m.qty_after)}</td>
                                            <td className={`${tdCls} text-xs text-slate-500`}>
                                                {m.reference_number && <span className="font-mono font-semibold text-slate-700 mr-1">{m.reference_number}</span>}
                                                {m.notes}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={mutations} />
                    </>
                )}
            </div>
        </AppLayout>
    );
}
