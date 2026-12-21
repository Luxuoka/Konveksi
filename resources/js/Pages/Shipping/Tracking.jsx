import { Head, router, useForm, usePage } from '@inertiajs/react';
import { MapPin, Plus, Truck } from 'lucide-react';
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
    SearchInput,
    StatusBadge,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDateTime } from '../../lib/format';

export default function Tracking({ orders, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'shipping', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [selectedOrder, setSelectedOrder] = useState(null);

    const form = useForm({
        status: 'in_transit',
        location: '',
        description: '',
        recipient_received_by: '',
        event_time: new Date().toISOString().slice(0, 16),
    });

    const openAdd = (o) => {
        setSelectedOrder(o);
        form.setData({
            status: o.status === 'delivered' ? 'delivered' : 'in_transit',
            location: '',
            description: '',
            recipient_received_by: '',
            event_time: new Date().toISOString().slice(0, 16),
        });
    };

    return (
        <AppLayout>
            <Head title="Delivery Tracking" />
            <PageHeader
                title="Pengiriman — Delivery Tracking"
                subtitle="Lacak perjalanan paket dan perbarui checkpoint pengiriman hingga diterima pelanggan."
            />

            <div className="mb-5 max-w-md">
                <SearchInput
                    value={search}
                    onChange={(v) => {
                        setSearch(v);
                        router.get('/shipping/tracking', { search: v || undefined }, { preserveState: true, replace: true });
                    }}
                    placeholder="Cari no. DO, no. resi, atau penerima..."
                />
            </div>

            {orders.length === 0 ? (
                <div className={cardCls}>
                    <EmptyState icon={Truck} title="Belum ada pengiriman yang dilacak" description="Terbitkan Delivery Order untuk mulai melacak status pengiriman." />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {orders.map((o) => (
                        <div key={o.id} className={`${cardCls} p-5`}>
                            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-sm font-bold text-indigo-600">{o.do_number}</span>
                                        <StatusBadge status={o.status} />
                                    </div>
                                    <p className="mt-1 text-sm font-semibold text-slate-900">{o.recipient_name}</p>
                                    <p className="text-xs text-slate-500">
                                        {o.courier || 'Kurir belum diisi'} {o.tracking_number && `• Resi: ${o.tracking_number}`}
                                    </p>
                                </div>
                                {canManage && (
                                    <button type="button" onClick={() => openAdd(o)} className={btnSecondary}>
                                        <Plus className="h-3.5 w-3.5" /> Update
                                    </button>
                                )}
                            </div>
                            <div className="mt-4 space-y-3">
                                {(o.tracking_events || []).map((ev, idx) => (
                                    <div key={ev.id} className="flex gap-3">
                                        <div className="flex flex-col items-center">
                                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${idx === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                <MapPin className="h-3.5 w-3.5" />
                                            </span>
                                            {idx < o.tracking_events.length - 1 && <span className="w-px flex-1 bg-slate-200 my-1" />}
                                        </div>
                                        <div className="pb-2">
                                            <p className="text-xs font-bold text-slate-800">{ev.description}</p>
                                            <p className="text-[11px] text-slate-500">
                                                {ev.location || '-'} • {formatDateTime(ev.event_time)}
                                                {ev.recipient_received_by && ` • Diterima oleh: ${ev.recipient_received_by}`}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title={`Tambah Checkpoint — ${selectedOrder?.do_number}`} size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post(`/shipping/tracking/${selectedOrder.id}/events`, { onSuccess: () => setSelectedOrder(null) }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Status" required>
                            <select className={inputCls} value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                                <option value="scheduled">Terjadwal / Pickup</option>
                                <option value="in_transit">Dalam Perjalanan</option>
                                <option value="delivered">Diterima (Delivered)</option>
                                <option value="returned">Retur</option>
                            </select>
                        </FormField>
                        <FormField label="Waktu" required>
                            <input type="datetime-local" className={inputCls} value={form.data.event_time} onChange={(e) => form.setData('event_time', e.target.value)} />
                        </FormField>
                    </div>
                    <FormField label="Lokasi">
                        <input className={inputCls} value={form.data.location} onChange={(e) => form.setData('location', e.target.value)} placeholder="Mis. Hub Jakarta Timur" />
                    </FormField>
                    <FormField label="Keterangan" required error={form.errors.description}>
                        <textarea rows={2} className={inputCls} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} placeholder="Paket telah dipickup kurir..." />
                    </FormField>
                    {form.data.status === 'delivered' && (
                        <FormField label="Diterima Oleh">
                            <input className={inputCls} value={form.data.recipient_received_by} onChange={(e) => form.setData('recipient_received_by', e.target.value)} />
                        </FormField>
                    )}
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setSelectedOrder(null)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan Checkpoint</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
