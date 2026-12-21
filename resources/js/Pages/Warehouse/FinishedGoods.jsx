import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowUpRight, PackageCheck, Plus } from 'lucide-react';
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
import { can, formatDateTime, formatNumber } from '../../lib/format';

export default function FinishedGoods({ goods, totalAvailable, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'warehouse', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [addOpen, setAddOpen] = useState(false);
    const [dispatchItem, setDispatchItem] = useState(null);

    const addForm = useForm({ item_name: '', sku: '', size_label: '', qty_in: 1, location: 'Rak Barang Jadi', notes: '' });
    const outForm = useForm({ qty_out: 1, notes: '' });

    return (
        <AppLayout>
            <Head title="Gudang — Finished Goods" />
            <PageHeader
                title="Gudang — Finished Goods"
                subtitle="Stok barang jadi hasil QC Lulus siap packing dan pengiriman."
                actions={canManage && <button type="button" onClick={() => setAddOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Input Barang Jadi</button>}
            />

            <div className="mb-5 max-w-xs">
                <StatCard label="Total Stok Siap Kirim" value={`${formatNumber(totalAvailable)} pcs`} icon={PackageCheck} tone="emerald" />
            </div>

            <div className={cardCls}>
                <div className="border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/warehouse/finished-goods', { search: v || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari nama barang, SKU, atau rak..."
                        className="max-w-md"
                    />
                </div>

                {goods.data.length === 0 ? (
                    <EmptyState
                        icon={PackageCheck}
                        title="Belum ada barang jadi"
                        description="Barang jadi akan masuk otomatis saat order produksi selesai tahap QC, atau bisa diinput manual."
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>SKU / Ref</th>
                                        <th className={thCls}>Barang Jadi</th>
                                        <th className={thCls}>Size</th>
                                        <th className={thCls}>Masuk</th>
                                        <th className={thCls}>Keluar</th>
                                        <th className={thCls}>Tersedia</th>
                                        <th className={thCls}>Lokasi</th>
                                        <th className={thCls}>Update</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {goods.data.map((g) => (
                                        <tr key={g.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs text-indigo-600`}>{g.sku || '-'}</td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{g.item_name}</p>
                                                <p className="text-xs text-slate-400">{g.sales_order?.customer?.name || ''}</p>
                                            </td>
                                            <td className={tdCls}>{g.size_label || '-'}</td>
                                            <td className={`${tdCls} tabular-nums`}>{formatNumber(g.qty_in)}</td>
                                            <td className={`${tdCls} tabular-nums text-slate-500`}>{formatNumber(g.qty_out)}</td>
                                            <td className={`${tdCls} tabular-nums font-bold ${g.qty_available > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>{formatNumber(g.qty_available)} pcs</td>
                                            <td className={tdCls}>{g.location || '-'}</td>
                                            <td className={`${tdCls} text-xs text-slate-400 whitespace-nowrap`}>{formatDateTime(g.last_updated_at || g.updated_at)}</td>
                                            {canManage && (
                                                <td className={`${tdCls} text-right`}>
                                                    {g.qty_available > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => { setDispatchItem(g); outForm.setData({ qty_out: g.qty_available, notes: 'Keluar untuk pengiriman' }); }}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                                                        >
                                                            <ArrowUpRight className="h-3.5 w-3.5" /> Keluar
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={goods} />
                    </>
                )}
            </div>

            <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Input Barang Jadi Manual" size="md">
                <form onSubmit={(e) => { e.preventDefault(); addForm.post('/warehouse/finished-goods', { onSuccess: () => { setAddOpen(false); addForm.reset(); } }); }} className="space-y-4">
                    <FormField label="Nama Barang Jadi" required>
                        <input className={inputCls} value={addForm.data.item_name} onChange={(e) => addForm.setData('item_name', e.target.value)} />
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="SKU / Kode">
                            <input className={inputCls} value={addForm.data.sku} onChange={(e) => addForm.setData('sku', e.target.value)} />
                        </FormField>
                        <FormField label="Size / Keterangan">
                            <input className={inputCls} value={addForm.data.size_label} onChange={(e) => addForm.setData('size_label', e.target.value)} />
                        </FormField>
                        <FormField label="Qty Masuk" required>
                            <input type="number" min="1" className={inputCls} value={addForm.data.qty_in} onChange={(e) => addForm.setData('qty_in', e.target.value)} />
                        </FormField>
                        <FormField label="Lokasi Rak">
                            <input className={inputCls} value={addForm.data.location} onChange={(e) => addForm.setData('location', e.target.value)} />
                        </FormField>
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setAddOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={addForm.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>

            <Modal open={Boolean(dispatchItem)} onClose={() => setDispatchItem(null)} title={`Keluarkan Barang Jadi — ${dispatchItem?.item_name}`} size="sm">
                <form onSubmit={(e) => { e.preventDefault(); outForm.post(`/warehouse/finished-goods/${dispatchItem.id}/dispatch`, { onSuccess: () => setDispatchItem(null) }); }} className="space-y-4">
                    <p className="text-xs text-slate-500">Tersedia: <strong>{dispatchItem?.qty_available} pcs</strong></p>
                    <FormField label="Jumlah Keluar" required>
                        <input type="number" min="1" max={dispatchItem?.qty_available} className={inputCls} value={outForm.data.qty_out} onChange={(e) => outForm.setData('qty_out', e.target.value)} />
                    </FormField>
                    <FormField label="Catatan">
                        <input className={inputCls} value={outForm.data.notes} onChange={(e) => outForm.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setDispatchItem(null)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={outForm.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
