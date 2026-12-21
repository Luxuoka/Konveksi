import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { PackageCheck, Plus, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
    btnPrimary,
    btnSecondary,
    cardCls,
    ConfirmModal,
    EmptyState,
    FormField,
    inputCls,
    Modal,
    PageHeader,
    Pagination,
    SearchInput,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatNumber, todayISO } from '../../lib/format';

export default function PackingIndex({ packingLists, salesOrders, employees, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'packing', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        sales_order_id: '',
        packed_by: '',
        packing_date: todayISO(),
        total_boxes: 1,
        total_weight_kg: 0,
        dimensions: '',
        status: 'packing',
        notes: '',
        items: [{ item_name: '', size_label: '', box_no: 1, qty: 1, notes: '' }],
    });

    const selectSalesOrder = (soId) => {
        const so = salesOrders.find((x) => String(x.id) === String(soId));
        if (!so) {
            form.setData('sales_order_id', '');
            return;
        }
        const loaded = (so.items || []).map((it) => ({
            item_name: it.item_name,
            size_label: it.size_breakdown ? Object.entries(it.size_breakdown).map(([k, v]) => `${k}:${v}`).join(', ') : '',
            box_no: 1,
            qty: it.qty,
            notes: '',
        }));
        form.setData({
            ...form.data,
            sales_order_id: soId,
            items: loaded.length ? loaded : form.data.items,
        });
    };

    const addItem = () => form.setData('items', [...form.data.items, { item_name: '', size_label: '', box_no: 1, qty: 1, notes: '' }]);
    const updateItem = (i, patch) => form.setData('items', form.data.items.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
    const removeItem = (i) => {
        if (form.data.items.length === 1) return;
        form.setData('items', form.data.items.filter((_, idx) => idx !== i));
    };

    return (
        <AppLayout>
            <Head title="Packing List" />
            <PageHeader
                title="Packing — Packing List"
                subtitle="Susun daftar barang per koli/dus, berat total, dan cetak packing list siap kirim."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Buat Packing List</button>}
            />

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => { setSearch(v); router.get('/packing', { search: v || undefined, status: status || undefined }, { preserveState: true, replace: true }); }}
                        placeholder="Cari no. packing list atau pelanggan..."
                        className="flex-1"
                    />
                    <select value={status} onChange={(e) => { setStatus(e.target.value); router.get('/packing', { search: search || undefined, status: e.target.value || undefined }, { preserveState: true, replace: true }); }} className={`${inputCls} sm:w-44`}>
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="packing">Packing</option>
                        <option value="ready_to_ship">Siap Kirim</option>
                        <option value="shipped">Dikirim</option>
                    </select>
                </div>

                {packingLists.data.length === 0 ? (
                    <EmptyState
                        icon={PackageCheck}
                        title="Belum ada packing list"
                        description="Buat packing list dari pesanan yang sudah lulus QC sebelum menerbitkan Delivery Order."
                        action={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Buat Packing List</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Packing</th>
                                        <th className={thCls}>Order / Pelanggan</th>
                                        <th className={thCls}>Tanggal</th>
                                        <th className={thCls}>Koli / Qty / Berat</th>
                                        <th className={thCls}>Petugas</th>
                                        <th className={thCls}>Status</th>
                                        <th className={`${thCls} text-right`}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {packingLists.data.map((pl) => (
                                        <tr key={pl.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs font-bold text-indigo-600`}>{pl.packing_number}</td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{pl.customer?.name || '-'}</p>
                                                <p className="text-xs text-slate-400">{pl.sales_order?.order_number || 'Manual'}</p>
                                            </td>
                                            <td className={`${tdCls} whitespace-nowrap`}>{formatDate(pl.packing_date)}</td>
                                            <td className={`${tdCls} tabular-nums text-xs`}>
                                                <span className="font-bold text-slate-800">{pl.total_boxes} koli</span> •{' '}
                                                <span>{formatNumber(pl.total_qty)} pcs</span> •{' '}
                                                <span>{pl.total_weight_kg} kg</span>
                                            </td>
                                            <td className={tdCls}>{pl.packer?.name || '-'}</td>
                                            <td className={tdCls}>
                                                {canManage ? (
                                                    <select
                                                        value={pl.status}
                                                        onChange={(e) => router.patch(`/packing/${pl.id}/status`, { status: e.target.value })}
                                                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                                                    >
                                                        <option value="draft">Draft</option>
                                                        <option value="packing">Packing</option>
                                                        <option value="ready_to_ship">Siap Kirim</option>
                                                        <option value="shipped">Dikirim</option>
                                                    </select>
                                                ) : (
                                                    <StatusBadge status={pl.status} />
                                                )}
                                            </td>
                                            <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                <Link href={`/packing/${pl.id}/print`} className="inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" title="Cetak Packing List">
                                                    <Printer className="h-4 w-4" />
                                                </Link>
                                                {canManage && (
                                                    <button type="button" onClick={() => setDeleting(pl)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={packingLists} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Packing List Baru" size="xl">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/packing', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <FormField label="Muat dari Sales Order" className="sm:col-span-2">
                            <select className={inputCls} value={form.data.sales_order_id} onChange={(e) => selectSalesOrder(e.target.value)}>
                                <option value="">— Manual / Pilih Order —</option>
                                {salesOrders.map((o) => <option key={o.id} value={o.id}>{o.order_number} — {o.customer?.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Tanggal Packing" required>
                            <input type="date" className={inputCls} value={form.data.packing_date} onChange={(e) => form.setData('packing_date', e.target.value)} />
                        </FormField>
                        <FormField label="Jumlah Koli / Dus" required>
                            <input type="number" min="1" className={inputCls} value={form.data.total_boxes} onChange={(e) => form.setData('total_boxes', e.target.value)} />
                        </FormField>
                        <FormField label="Berat Total (kg)">
                            <input type="number" step="0.1" min="0" className={inputCls} value={form.data.total_weight_kg} onChange={(e) => form.setData('total_weight_kg', e.target.value)} />
                        </FormField>
                        <FormField label="Petugas Packing">
                            <select className={inputCls} value={form.data.packed_by} onChange={(e) => form.setData('packed_by', e.target.value)}>
                                <option value="">— Opsional —</option>
                                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                            </select>
                        </FormField>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Isi Packing List</span>
                            <button type="button" onClick={addItem} className="text-xs font-semibold text-indigo-600 hover:underline">+ Tambah Baris</button>
                        </div>
                        {form.data.items.map((it, i) => (
                            <div key={i} className="grid grid-cols-12 gap-2 items-center">
                                <input className={`${inputCls} col-span-4`} placeholder="Nama barang" value={it.item_name} onChange={(e) => updateItem(i, { item_name: e.target.value })} required />
                                <input className={`${inputCls} col-span-3`} placeholder="Size (M:5, L:10)" value={it.size_label} onChange={(e) => updateItem(i, { size_label: e.target.value })} />
                                <input type="number" min="1" className={`${inputCls} col-span-2`} placeholder="Koli#" value={it.box_no} onChange={(e) => updateItem(i, { box_no: e.target.value })} />
                                <input type="number" min="1" className={`${inputCls} col-span-2`} placeholder="Qty" value={it.qty} onChange={(e) => updateItem(i, { qty: e.target.value })} />
                                <button type="button" onClick={() => removeItem(i)} className="col-span-1 text-center text-rose-500 hover:text-rose-700"><Trash2 className="h-4 w-4 mx-auto" /></button>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Dimensi Paket">
                            <input className={inputCls} value={form.data.dimensions} onChange={(e) => form.setData('dimensions', e.target.value)} placeholder="50x40x30 cm" />
                        </FormField>
                        <FormField label="Status">
                            <select className={inputCls} value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                                <option value="draft">Draft</option>
                                <option value="packing">Packing</option>
                                <option value="ready_to_ship">Siap Kirim</option>
                            </select>
                        </FormField>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan Packing List</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/packing/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus packing list ${deleting?.packing_number}?`}
            />
        </AppLayout>
    );
}
