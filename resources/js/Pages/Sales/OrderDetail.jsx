import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Factory, ImagePlus, Pencil, Printer, Wallet } from 'lucide-react';
import { useState } from 'react';
import {
    btnPrimary,
    btnSecondary,
    cardCls,
    FormField,
    inputCls,
    Modal,
    PageHeader,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatRupiah, SERVICE_TYPE_LABELS, STAGE_LABELS, todayISO } from '../../lib/format';

export default function OrderDetail({ order }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'sales', 'manage');

    const [prodModal, setProdModal] = useState(false);
    const [payModal, setPayModal] = useState(false);
    const [mockupModal, setMockupModal] = useState(false);

    const balance = Math.max(0, Number(order.total_amount) - Number(order.paid_amount));
    const totalCogs = (order.production_costs || []).reduce((acc, c) => acc + Number(c.total_cost || 0), 0);

    const prodForm = useForm({
        initial_stage: order.service_type === 'cmt' ? 'cutting' : 'printing',
        notes: order.production_notes || '',
    });

    const payForm = useForm({
        sales_order_id: order.id,
        payment_date: todayISO(),
        payment_type: Number(order.paid_amount) === 0 ? 'dp' : 'pelunasan',
        amount: balance > 0 ? balance : '',
        method: 'transfer',
        reference_no: '',
        notes: '',
        proof: null,
    });

    const mockupForm = useForm({
        sales_order_id: order.id,
        title: '',
        version: `v${(order.mockups?.length || 0) + 1}`,
        status: 'pending',
        notes: '',
        file: null,
    });

    return (
        <AppLayout>
            <Head title={`Order ${order.order_number}`} />
            <PageHeader
                title={`Pesanan ${order.order_number}`}
                subtitle={`${order.customer?.name || '-'} • ${SERVICE_TYPE_LABELS[order.service_type] || order.service_type}`}
                actions={
                    <>
                        <Link href="/sales/orders" className={btnSecondary}>
                            <ArrowLeft className="h-4 w-4" /> Daftar
                        </Link>
                        <Link href={`/sales/orders/${order.id}/print`} className={btnSecondary}>
                            <Printer className="h-4 w-4" /> Cetak Invoice
                        </Link>
                        {canManage && (
                            <>
                                <Link href={`/sales/orders/${order.id}/edit`} className={btnSecondary}>
                                    <Pencil className="h-4 w-4" /> Edit
                                </Link>
                                <button type="button" onClick={() => setPayModal(true)} className={btnSecondary}>
                                    <Wallet className="h-4 w-4 text-emerald-600" /> Catat Payment
                                </button>
                                <button type="button" onClick={() => setProdModal(true)} className={btnPrimary}>
                                    <Factory className="h-4 w-4" /> Kirim ke Produksi
                                </button>
                            </>
                        )}
                    </>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 space-y-5">
                    {/* Items */}
                    <div className={`${cardCls} overflow-hidden`}>
                        <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900">Item Pesanan</h3>
                            <div className="flex items-center gap-2">
                                <StatusBadge status={order.priority} />
                                <StatusBadge status={order.status} />
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Item</th>
                                        <th className={thCls}>Rincian Size</th>
                                        <th className={thCls}>Qty</th>
                                        <th className={thCls}>Harga</th>
                                        <th className={thCls}>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {order.items.map((it) => (
                                        <tr key={it.id}>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{it.item_name}</p>
                                                {it.description && <p className="text-xs text-slate-400">{it.description}</p>}
                                            </td>
                                            <td className={tdCls}>
                                                {it.size_breakdown ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {Object.entries(it.size_breakdown).map(([k, v]) => (
                                                            <span key={k} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                                                {k}:{v}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : '-'}
                                            </td>
                                            <td className={`${tdCls} tabular-nums`}>{it.qty} {it.unit}</td>
                                            <td className={`${tdCls} tabular-nums`}>{formatRupiah(it.unit_price)}</td>
                                            <td className={`${tdCls} font-semibold tabular-nums`}>{formatRupiah(it.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mockups */}
                    <div className={`${cardCls} p-5`}>
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900">Mockup / Lampiran Desain ({order.mockups?.length || 0})</h3>
                            {canManage && (
                                <button type="button" onClick={() => setMockupModal(true)} className={btnSecondary}>
                                    <ImagePlus className="h-4 w-4" /> Upload Mockup
                                </button>
                            )}
                        </div>
                        {order.mockups?.length === 0 ? (
                            <p className="text-xs text-slate-400 py-4 text-center">Belum ada mockup yang diunggah untuk pesanan ini.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {order.mockups.map((m) => (
                                    <div key={m.id} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                                        {m.mime_type?.startsWith('image/') ? (
                                            <a href={`/storage/${m.file_path}`} target="_blank" rel="noreferrer">
                                                <img src={`/storage/${m.file_path}`} alt={m.title} className="h-36 w-full object-cover" />
                                            </a>
                                        ) : (
                                            <a href={`/storage/${m.file_path}`} target="_blank" rel="noreferrer" className="flex h-36 items-center justify-center text-xs font-semibold text-indigo-600 hover:underline">
                                                Buka File ({m.original_name})
                                            </a>
                                        )}
                                        <div className="p-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-xs font-bold text-slate-800 truncate">{m.title} ({m.version})</p>
                                                <StatusBadge status={m.status} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Payments */}
                    <div className={`${cardCls} overflow-hidden`}>
                        <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900">Riwayat Pembayaran / DP</h3>
                            <StatusBadge status={order.payment_status} />
                        </div>
                        {order.payments?.length === 0 ? (
                            <p className="p-6 text-center text-xs text-slate-400">Belum ada pembayaran yang dicatat.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th className={thCls}>No. Bayar</th>
                                            <th className={thCls}>Tanggal</th>
                                            <th className={thCls}>Tipe</th>
                                            <th className={thCls}>Metode</th>
                                            <th className={thCls}>Nominal</th>
                                            <th className={thCls}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {order.payments.map((p) => (
                                            <tr key={p.id}>
                                                <td className={`${tdCls} font-mono text-xs`}>{p.payment_number}</td>
                                                <td className={tdCls}>{formatDate(p.payment_date)}</td>
                                                <td className={`${tdCls} uppercase text-xs font-semibold`}>{p.payment_type}</td>
                                                <td className={`${tdCls} capitalize`}>{p.method}</td>
                                                <td className={`${tdCls} font-bold tabular-nums`}>{formatRupiah(p.amount)}</td>
                                                <td className={tdCls}><StatusBadge status={p.status} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Summary Column */}
                <div className="space-y-5">
                    <div className={`${cardCls} p-5 space-y-2.5 text-sm`}>
                        <h3 className="text-sm font-bold text-slate-900 mb-3">Ringkasan Tagihan</h3>
                        <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="tabular-nums">{formatRupiah(order.subtotal)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Diskon</span><span className="tabular-nums">-{formatRupiah(order.discount_amount)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">PPN ({order.tax_percent}%)</span><span className="tabular-nums">{formatRupiah(order.tax_amount)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Ongkir</span><span className="tabular-nums">{formatRupiah(order.shipping_cost)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Biaya Lain</span><span className="tabular-nums">{formatRupiah(order.other_cost)}</span></div>
                        <div className="border-t border-slate-200 pt-2.5 flex justify-between font-bold text-slate-900">
                            <span>Grand Total</span><span className="tabular-nums">{formatRupiah(order.total_amount)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-600 font-semibold">
                            <span>Sudah Dibayar</span><span className="tabular-nums">{formatRupiah(order.paid_amount)}</span>
                        </div>
                        <div className="flex justify-between text-rose-600 font-bold">
                            <span>Sisa Tagihan</span><span className="tabular-nums">{formatRupiah(balance)}</span>
                        </div>
                        <div className="border-t border-slate-100 pt-2.5 mt-2 flex justify-between text-xs text-slate-500">
                            <span>HPP Aktual Tercatat</span><span className="tabular-nums font-semibold text-slate-700">{formatRupiah(totalCogs)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>Est. Laba Kotor</span>
                            <span className="tabular-nums font-semibold text-emerald-700">{formatRupiah(Number(order.total_amount) - totalCogs)}</span>
                        </div>
                    </div>

                    <div className={`${cardCls} p-5 space-y-3`}>
                        <h3 className="text-sm font-bold text-slate-900">Status & SPK Produksi</h3>
                        {canManage && (
                            <select
                                className={inputCls}
                                value={order.status}
                                onChange={(e) => router.patch(`/sales/orders/${order.id}/status`, { status: e.target.value })}
                            >
                                <option value="draft">Draft</option>
                                <option value="confirmed">Dikonfirmasi</option>
                                <option value="in_production">Proses Produksi</option>
                                <option value="qc_passed">Lulus QC</option>
                                <option value="packing">Packing</option>
                                <option value="shipped">Dikirim</option>
                                <option value="completed">Selesai</option>
                                <option value="cancelled">Dibatalkan</option>
                            </select>
                        )}
                        <div className="text-xs text-slate-500 space-y-1">
                            <p>Tanggal Order: <span className="font-semibold text-slate-700">{formatDate(order.order_date)}</span></p>
                            <p>Target Deadline: <span className="font-semibold text-slate-700">{formatDate(order.due_date)}</span></p>
                        </div>
                        {order.production_orders?.length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-slate-100">
                                {order.production_orders.map((spk) => (
                                    <div key={spk.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-indigo-600">{spk.spk_number}</span>
                                            <StatusBadge status={spk.status} />
                                        </div>
                                        <p className="mt-1 text-slate-600">Tahap: <span className="font-semibold">{STAGE_LABELS[spk.current_stage] || spk.current_stage}</span></p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <Modal open={prodModal} onClose={() => setProdModal(false)} title="Kirim Pesanan ke Produksi (Buat SPK)" size="md">
                <form onSubmit={(e) => { e.preventDefault(); prodForm.post(`/sales/orders/${order.id}/send-to-production`, { onSuccess: () => setProdModal(false) }); }} className="space-y-4">
                    <FormField label="Tahap Awal Produksi" required>
                        <select className={inputCls} value={prodForm.data.initial_stage} onChange={(e) => prodForm.setData('initial_stage', e.target.value)}>
                            <option value="printing">Printing</option>
                            <option value="press">Press</option>
                            <option value="cutting">Cutting</option>
                            <option value="sewing">Sewing</option>
                            <option value="finishing">Finishing</option>
                            <option value="qc">QC</option>
                        </select>
                    </FormField>
                    <FormField label="Instruksi / Catatan Produksi">
                        <textarea rows={3} className={inputCls} value={prodForm.data.notes} onChange={(e) => prodForm.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setProdModal(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={prodForm.processing} className={btnPrimary}>Buat SPK</button>
                    </div>
                </form>
            </Modal>

            <Modal open={payModal} onClose={() => setPayModal(false)} title="Catat DP / Pembayaran" size="md">
                <form onSubmit={(e) => { e.preventDefault(); payForm.post('/sales/payments', { forceFormData: true, onSuccess: () => setPayModal(false) }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Tanggal Bayar" required>
                            <input type="date" className={inputCls} value={payForm.data.payment_date} onChange={(e) => payForm.setData('payment_date', e.target.value)} />
                        </FormField>
                        <FormField label="Tipe Pembayaran" required>
                            <select className={inputCls} value={payForm.data.payment_type} onChange={(e) => payForm.setData('payment_type', e.target.value)}>
                                <option value="dp">DP (Uang Muka)</option>
                                <option value="termin">Termin</option>
                                <option value="pelunasan">Pelunasan</option>
                                <option value="refund">Refund</option>
                            </select>
                        </FormField>
                        <FormField label="Nominal (Rp)" required error={payForm.errors.amount}>
                            <input type="number" min="1" className={inputCls} value={payForm.data.amount} onChange={(e) => payForm.setData('amount', e.target.value)} />
                        </FormField>
                        <FormField label="Metode" required>
                            <select className={inputCls} value={payForm.data.method} onChange={(e) => payForm.setData('method', e.target.value)}>
                                <option value="transfer">Transfer Bank</option>
                                <option value="tunai">Tunai</option>
                                <option value="qris">QRIS</option>
                                <option value="giro">Giro / Cek</option>
                                <option value="lainnya">Lainnya</option>
                            </select>
                        </FormField>
                    </div>
                    <FormField label="No. Referensi / Bank">
                        <input className={inputCls} value={payForm.data.reference_no} onChange={(e) => payForm.setData('reference_no', e.target.value)} />
                    </FormField>
                    <FormField label="Bukti Transfer (Opsional)">
                        <input type="file" accept="image/*,.pdf" className={inputCls} onChange={(e) => payForm.setData('proof', e.target.files?.[0] || null)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setPayModal(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={payForm.processing} className={btnPrimary}>Simpan Pembayaran</button>
                    </div>
                </form>
            </Modal>

            <Modal open={mockupModal} onClose={() => setMockupModal(false)} title="Upload Mockup / Lampiran" size="md">
                <form onSubmit={(e) => { e.preventDefault(); mockupForm.post('/sales/mockups', { forceFormData: true, onSuccess: () => setMockupModal(false) }); }} className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                        <FormField label="Judul" required className="col-span-2">
                            <input className={inputCls} value={mockupForm.data.title} onChange={(e) => mockupForm.setData('title', e.target.value)} placeholder="Desain Depan Belakang" />
                        </FormField>
                        <FormField label="Versi">
                            <input className={inputCls} value={mockupForm.data.version} onChange={(e) => mockupForm.setData('version', e.target.value)} />
                        </FormField>
                    </div>
                    <FormField label="File Desain (PNG/JPG/WebP/PDF/SVG)" required error={mockupForm.errors.file}>
                        <input type="file" accept="image/*,.pdf,.svg" className={inputCls} onChange={(e) => mockupForm.setData('file', e.target.files?.[0] || null)} />
                    </FormField>
                    <FormField label="Catatan">
                        <textarea rows={2} className={inputCls} value={mockupForm.data.notes} onChange={(e) => mockupForm.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setMockupModal(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={mockupForm.processing} className={btnPrimary}>Upload</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
