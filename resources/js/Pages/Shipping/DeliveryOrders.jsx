import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { FileText, Plus, Trash2, Truck } from 'lucide-react';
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
import { can, formatDate, formatRupiah, todayISO } from '../../lib/format';

export default function DeliveryOrders({ orders, packingLists, salesOrders, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'shipping', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        sales_order_id: '',
        packing_list_id: '',
        ship_date: todayISO(),
        estimated_arrival: '',
        recipient_name: '',
        recipient_phone: '',
        shipping_address: '',
        courier: '',
        driver_name: '',
        tracking_number: '',
        shipping_cost: 0,
        status: 'scheduled',
        notes: '',
    });

    const selectPacking = (plId) => {
        const pl = packingLists.find((x) => String(x.id) === String(plId));
        if (!pl) return form.setData('packing_list_id', '');
        form.setData({
            ...form.data,
            packing_list_id: plId,
            sales_order_id: pl.sales_order_id || form.data.sales_order_id,
            recipient_name: pl.customer?.name || form.data.recipient_name,
            recipient_phone: pl.customer?.phone || form.data.recipient_phone,
            shipping_address: pl.customer?.address || form.data.shipping_address,
        });
    };

    const selectSalesOrder = (soId) => {
        const so = salesOrders.find((x) => String(x.id) === String(soId));
        if (!so) return form.setData('sales_order_id', '');
        form.setData({
            ...form.data,
            sales_order_id: soId,
            recipient_name: so.customer?.name || form.data.recipient_name,
            recipient_phone: so.customer?.phone || form.data.recipient_phone,
            shipping_address: so.customer?.address || form.data.shipping_address,
        });
    };

    return (
        <AppLayout>
            <Head title="Delivery Order" />
            <PageHeader
                title="Pengiriman — Delivery Order"
                subtitle="Kelola pengiriman barang, kurir/ekspedisi, no. resi, dan terbitkan Surat Jalan otomatis."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Buat Delivery Order</button>}
            />

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => { setSearch(v); router.get('/shipping/delivery-orders', { search: v || undefined, status: status || undefined }, { preserveState: true, replace: true }); }}
                        placeholder="Cari no. DO, surat jalan, resi, atau penerima..."
                        className="flex-1"
                    />
                    <select value={status} onChange={(e) => { setStatus(e.target.value); router.get('/shipping/delivery-orders', { search: search || undefined, status: e.target.value || undefined }, { preserveState: true, replace: true }); }} className={`${inputCls} sm:w-48`}>
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="scheduled">Terjadwal</option>
                        <option value="in_transit">Dalam Perjalanan</option>
                        <option value="delivered">Terkirim</option>
                        <option value="returned">Retur</option>
                    </select>
                </div>

                {orders.data.length === 0 ? (
                    <EmptyState
                        icon={Truck}
                        title="Belum ada Delivery Order"
                        description="Buat Delivery Order untuk mengirim barang ke pelanggan sekaligus menerbitkan Surat Jalan."
                        action={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Buat Delivery Order</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. DO / Surat Jalan</th>
                                        <th className={thCls}>Penerima</th>
                                        <th className={thCls}>Tgl Kirim</th>
                                        <th className={thCls}>Kurir / Resi</th>
                                        <th className={thCls}>Ongkir</th>
                                        <th className={thCls}>Status</th>
                                        <th className={`${thCls} text-right`}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {orders.data.map((d) => (
                                        <tr key={d.id} className="hover:bg-slate-50/60">
                                            <td className={tdCls}>
                                                <p className="font-mono text-xs font-bold text-indigo-600">{d.do_number}</p>
                                                <p className="font-mono text-[11px] text-slate-400">{d.surat_jalan_number}</p>
                                            </td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{d.recipient_name}</p>
                                                <p className="text-xs text-slate-400 truncate max-w-[200px]">{d.shipping_address}</p>
                                            </td>
                                            <td className={`${tdCls} whitespace-nowrap text-xs`}>
                                                <p>{formatDate(d.ship_date)}</p>
                                                {d.estimated_arrival && <p className="text-slate-400">ETA: {formatDate(d.estimated_arrival)}</p>}
                                            </td>
                                            <td className={tdCls}>
                                                <p className="text-xs font-semibold text-slate-700">{d.courier || d.driver_name || '-'}</p>
                                                <p className="font-mono text-[11px] text-slate-400">{d.tracking_number || '-'}</p>
                                            </td>
                                            <td className={`${tdCls} tabular-nums`}>{formatRupiah(d.shipping_cost)}</td>
                                            <td className={tdCls}>
                                                {canManage ? (
                                                    <select
                                                        value={d.status}
                                                        onChange={(e) => router.patch(`/shipping/delivery-orders/${d.id}/status`, { status: e.target.value })}
                                                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                                                    >
                                                        <option value="draft">Draft</option>
                                                        <option value="scheduled">Terjadwal</option>
                                                        <option value="in_transit">Dalam Perjalanan</option>
                                                        <option value="delivered">Terkirim</option>
                                                        <option value="returned">Retur</option>
                                                    </select>
                                                ) : (
                                                    <StatusBadge status={d.status} />
                                                )}
                                            </td>
                                            <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                <Link href={`/shipping/surat-jalan/${d.id}/print`} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 mr-1">
                                                    <FileText className="h-3.5 w-3.5" /> SJ
                                                </Link>
                                                {canManage && (
                                                    <button type="button" onClick={() => setDeleting(d)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={orders} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Delivery Order & Surat Jalan" size="lg">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/shipping/delivery-orders', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Dari Packing List (Opsional)">
                            <select className={inputCls} value={form.data.packing_list_id} onChange={(e) => selectPacking(e.target.value)}>
                                <option value="">— Pilih Packing List —</option>
                                {packingLists.map((p) => <option key={p.id} value={p.id}>{p.packing_number} — {p.customer?.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Dari Sales Order (Opsional)">
                            <select className={inputCls} value={form.data.sales_order_id} onChange={(e) => selectSalesOrder(e.target.value)}>
                                <option value="">— Pilih Sales Order —</option>
                                {salesOrders.map((s) => <option key={s.id} value={s.id}>{s.order_number} — {s.customer?.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Tanggal Kirim" required>
                            <input type="date" className={inputCls} value={form.data.ship_date} onChange={(e) => form.setData('ship_date', e.target.value)} />
                        </FormField>
                        <FormField label="Estimasi Tiba">
                            <input type="date" className={inputCls} value={form.data.estimated_arrival} onChange={(e) => form.setData('estimated_arrival', e.target.value)} />
                        </FormField>
                        <FormField label="Nama Penerima" required error={form.errors.recipient_name}>
                            <input className={inputCls} value={form.data.recipient_name} onChange={(e) => form.setData('recipient_name', e.target.value)} />
                        </FormField>
                        <FormField label="No. HP Penerima">
                            <input className={inputCls} value={form.data.recipient_phone} onChange={(e) => form.setData('recipient_phone', e.target.value)} />
                        </FormField>
                        <FormField label="Alamat Tujuan" required className="sm:col-span-2" error={form.errors.shipping_address}>
                            <textarea rows={2} className={inputCls} value={form.data.shipping_address} onChange={(e) => form.setData('shipping_address', e.target.value)} />
                        </FormField>
                        <FormField label="Kurir / Ekspedisi">
                            <input className={inputCls} value={form.data.courier} onChange={(e) => form.setData('courier', e.target.value)} placeholder="JNE / J&T / Indah Cargo / Armada Sendiri" />
                        </FormField>
                        <FormField label="Nama Supir / Driver">
                            <input className={inputCls} value={form.data.driver_name} onChange={(e) => form.setData('driver_name', e.target.value)} />
                        </FormField>
                        <FormField label="No. Resi / AWB">
                            <input className={inputCls} value={form.data.tracking_number} onChange={(e) => form.setData('tracking_number', e.target.value)} />
                        </FormField>
                        <FormField label="Ongkos Kirim (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.shipping_cost} onChange={(e) => form.setData('shipping_cost', e.target.value)} />
                        </FormField>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Terbitkan DO & Surat Jalan</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/shipping/delivery-orders/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus Delivery Order ${deleting?.do_number}?`}
            />
        </AppLayout>
    );
}
