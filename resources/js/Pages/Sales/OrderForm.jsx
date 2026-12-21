import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { btnPrimary, btnSecondary, cardCls, FormField, inputCls, PageHeader } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { formatRupiah, todayISO } from '../../lib/format';

function addDaysISO(days) {
    const d = new Date();
    d.setDate(d.getDate() + Number(days || 7));
    return d.toISOString().slice(0, 10);
}

const emptyItem = () => ({
    product_id: '',
    printing_service_id: '',
    item_name: '',
    description: '',
    size_breakdown: {},
    qty: 1,
    unit: 'pcs',
    unit_price: 0,
    discount_amount: 0,
});

export default function OrderForm({ order, customers, products, printingServices, sizes, defaultTaxPercent, defaultLeadDays }) {
    const isEdit = Boolean(order);

    const form = useForm({
        customer_id: order?.customer_id || '',
        order_date: order?.order_date || todayISO(),
        due_date: order?.due_date || addDaysISO(defaultLeadDays),
        priority: order?.priority || 'normal',
        service_type: order?.service_type || 'full_order',
        status: order?.status || 'confirmed',
        discount_amount: order?.discount_amount ?? 0,
        tax_percent: order?.tax_percent ?? defaultTaxPercent ?? 0,
        shipping_cost: order?.shipping_cost ?? 0,
        other_cost: order?.other_cost ?? 0,
        notes: order?.notes || '',
        production_notes: order?.production_notes || '',
        items: order?.items?.length
            ? order.items.map((it) => ({
                  product_id: it.product_id || '',
                  printing_service_id: it.printing_service_id || '',
                  item_name: it.item_name,
                  description: it.description || '',
                  size_breakdown: it.size_breakdown || {},
                  qty: it.qty,
                  unit: it.unit,
                  unit_price: Number(it.unit_price),
                  discount_amount: Number(it.discount_amount || 0),
              }))
            : [emptyItem()],
    });

    const updateItem = (idx, patch) => {
        const next = form.data.items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
        form.setData('items', next);
    };

    const pickProduct = (idx, productId) => {
        const p = products.find((x) => String(x.id) === String(productId));
        if (!p) {
            updateItem(idx, { product_id: '' });
            return;
        }
        updateItem(idx, {
            product_id: p.id,
            item_name: p.name,
            unit: p.unit,
            unit_price: Number(p.selling_price || 0),
        });
    };

    const pickService = (idx, serviceId) => {
        const s = printingServices.find((x) => String(x.id) === String(serviceId));
        if (!s) {
            updateItem(idx, { printing_service_id: '' });
            return;
        }
        const cur = form.data.items[idx];
        updateItem(idx, {
            printing_service_id: s.id,
            item_name: cur.item_name || s.name,
            unit: cur.product_id ? cur.unit : s.unit,
            unit_price: cur.product_id ? Number(cur.unit_price) : Number(s.price || 0),
        });
    };

    const updateSizeQty = (idx, sizeCode, value) => {
        const cur = form.data.items[idx];
        const nextBd = { ...(cur.size_breakdown || {}), [sizeCode]: Math.max(0, Number(value || 0)) };
        const sumQty = Object.values(nextBd).reduce((a, b) => a + Number(b || 0), 0);
        updateItem(idx, { size_breakdown: nextBd, qty: sumQty > 0 ? sumQty : cur.qty });
    };

    const addItem = () => form.setData('items', [...form.data.items, emptyItem()]);
    const removeItem = (idx) => {
        if (form.data.items.length === 1) return;
        form.setData('items', form.data.items.filter((_, i) => i !== idx));
    };

    const subtotal = form.data.items.reduce(
        (acc, it) => acc + Math.max(0, Number(it.qty || 0) * Number(it.unit_price || 0) - Number(it.discount_amount || 0)),
        0,
    );
    const taxable = Math.max(0, subtotal - Number(form.data.discount_amount || 0));
    const taxAmount = Math.round(taxable * (Number(form.data.tax_percent || 0) / 100));
    const grandTotal = taxable + taxAmount + Number(form.data.shipping_cost || 0) + Number(form.data.other_cost || 0);

    const submit = (e) => {
        e.preventDefault();
        if (isEdit) {
            form.put(`/sales/orders/${order.id}`);
        } else {
            form.post('/sales/orders');
        }
    };

    return (
        <AppLayout>
            <Head title={isEdit ? `Edit ${order.order_number}` : 'Buat Pesanan'} />
            <PageHeader
                title={isEdit ? `Edit Pesanan — ${order.order_number}` : 'Buat Pesanan Baru'}
                subtitle="Isi informasi pelanggan, item pesanan, breakdown size, dan perhitungan biaya."
                actions={
                    <Link href="/sales/orders" className={btnSecondary}>
                        <ArrowLeft className="h-4 w-4" /> Kembali
                    </Link>
                }
            />

            <form onSubmit={submit} className="space-y-5">
                <div className={`${cardCls} p-5`}>
                    <h3 className="mb-4 text-sm font-bold text-slate-900">Informasi Utama Pesanan</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <FormField label="Pelanggan" required error={form.errors.customer_id} className="sm:col-span-2">
                            <select className={inputCls} value={form.data.customer_id} onChange={(e) => form.setData('customer_id', e.target.value)}>
                                <option value="">— Pilih Pelanggan —</option>
                                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                            </select>
                            {customers.length === 0 && (
                                <Link href="/master/customers" className="mt-1 inline-block text-xs font-semibold text-indigo-600 hover:underline">
                                    + Belum ada pelanggan, tambah dulu di Master Pelanggan
                                </Link>
                            )}
                        </FormField>
                        <FormField label="Tanggal Order" required error={form.errors.order_date}>
                            <input type="date" className={inputCls} value={form.data.order_date} onChange={(e) => form.setData('order_date', e.target.value)} />
                        </FormField>
                        <FormField label="Target Deadline">
                            <input type="date" className={inputCls} value={form.data.due_date} onChange={(e) => form.setData('due_date', e.target.value)} />
                        </FormField>
                        <FormField label="Tipe Layanan" required>
                            <select className={inputCls} value={form.data.service_type} onChange={(e) => form.setData('service_type', e.target.value)}>
                                <option value="full_order">Full Order (Bahan + Print + Jahit)</option>
                                <option value="jasa_printing">Jasa Printing / Sublim</option>
                                <option value="cmt">CMT / Makloon Jahit</option>
                            </select>
                        </FormField>
                        <FormField label="Prioritas" required>
                            <select className={inputCls} value={form.data.priority} onChange={(e) => form.setData('priority', e.target.value)}>
                                <option value="normal">Normal</option>
                                <option value="urgent">Urgent</option>
                                <option value="express">Express</option>
                            </select>
                        </FormField>
                        <FormField label="Status Order" required>
                            <select className={inputCls} value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                                <option value="draft">Draft</option>
                                <option value="confirmed">Dikonfirmasi</option>
                                {isEdit && (
                                    <>
                                        <option value="in_production">Proses Produksi</option>
                                        <option value="qc_passed">Lulus QC</option>
                                        <option value="packing">Packing</option>
                                        <option value="shipped">Dikirim</option>
                                        <option value="completed">Selesai</option>
                                        <option value="cancelled">Dibatalkan</option>
                                    </>
                                )}
                            </select>
                        </FormField>
                    </div>
                </div>

                {/* Line Items */}
                <div className={`${cardCls} p-5`}>
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">Daftar Item & Rincian Size</h3>
                        <button type="button" onClick={addItem} className={btnSecondary}>
                            <Plus className="h-4 w-4" /> Tambah Item
                        </button>
                    </div>

                    <div className="space-y-4">
                        {form.data.items.map((item, idx) => {
                            const lineSub = Math.max(0, Number(item.qty || 0) * Number(item.unit_price || 0) - Number(item.discount_amount || 0));
                            return (
                                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Item #{idx + 1}</span>
                                        {form.data.items.length > 1 && (
                                            <button type="button" onClick={() => removeItem(idx)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
                                                <Trash2 className="h-3.5 w-3.5" /> Hapus
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        <FormField label="Pilih Produk (Opsional)">
                                            <select className={inputCls} value={item.product_id} onChange={(e) => pickProduct(idx, e.target.value)}>
                                                <option value="">— Custom / Manual —</option>
                                                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatRupiah(p.selling_price)})</option>)}
                                            </select>
                                        </FormField>
                                        <FormField label="Jasa Printing (Opsional)">
                                            <select className={inputCls} value={item.printing_service_id} onChange={(e) => pickService(idx, e.target.value)}>
                                                <option value="">— Tidak Ada —</option>
                                                {printingServices.map((s) => <option key={s.id} value={s.id}>{s.name} ({formatRupiah(s.price)}/{s.unit})</option>)}
                                            </select>
                                        </FormField>
                                        <FormField label="Nama Item" required error={form.errors[`items.${idx}.item_name`]} className="sm:col-span-2">
                                            <input className={inputCls} value={item.item_name} onChange={(e) => updateItem(idx, { item_name: e.target.value })} placeholder="Mis. Jersey Futsal Fullprint Tim A" />
                                        </FormField>
                                        <FormField label="Qty Total" required>
                                            <input type="number" min="1" className={inputCls} value={item.qty} onChange={(e) => updateItem(idx, { qty: e.target.value })} />
                                        </FormField>
                                        <FormField label="Satuan" required>
                                            <input className={inputCls} value={item.unit} onChange={(e) => updateItem(idx, { unit: e.target.value })} />
                                        </FormField>
                                        <FormField label="Harga Satuan (Rp)" required>
                                            <input type="number" min="0" className={inputCls} value={item.unit_price} onChange={(e) => updateItem(idx, { unit_price: e.target.value })} />
                                        </FormField>
                                        <FormField label="Diskon Item (Rp)">
                                            <input type="number" min="0" className={inputCls} value={item.discount_amount} onChange={(e) => updateItem(idx, { discount_amount: e.target.value })} />
                                        </FormField>
                                    </div>

                                    {sizes.length > 0 && (
                                        <div>
                                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                                Breakdown Qty per Size (Otomatis hitung Qty Total)
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {sizes.map((s) => (
                                                    <div key={s.id} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1">
                                                        <span className="text-xs font-bold text-slate-700">{s.code}</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={item.size_breakdown?.[s.code] || ''}
                                                            onChange={(e) => updateSizeQty(idx, s.code, e.target.value)}
                                                            placeholder="0"
                                                            className="w-14 rounded border border-slate-200 px-1.5 py-0.5 text-center text-xs tabular-nums focus:border-indigo-500 focus:outline-none"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                                        <input
                                            className={`${inputCls} max-w-md text-xs py-1.5`}
                                            placeholder="Catatan spesifikasi item (bahan, kerah, lengan, dll.)"
                                            value={item.description}
                                            onChange={(e) => updateItem(idx, { description: e.target.value })}
                                        />
                                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                                            Subtotal: {formatRupiah(lineSub)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Notes & Totals */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className={`${cardCls} lg:col-span-2 p-5 space-y-4`}>
                        <FormField label="Catatan untuk Pelanggan / Invoice">
                            <textarea rows={3} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </FormField>
                        <FormField label="Catatan Teknis Produksi (SPK)">
                            <textarea rows={3} className={inputCls} value={form.data.production_notes} onChange={(e) => form.setData('production_notes', e.target.value)} placeholder="Instruksi warna, jenis kain, jahitan, label, packaging..." />
                        </FormField>
                    </div>

                    <div className={`${cardCls} p-5 space-y-3`}>
                        <h3 className="text-sm font-bold text-slate-900">Ringkasan Biaya</h3>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Subtotal Item</span>
                            <span className="font-semibold tabular-nums">{formatRupiah(subtotal)}</span>
                        </div>
                        <FormField label="Diskon Order (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.discount_amount} onChange={(e) => form.setData('discount_amount', e.target.value)} />
                        </FormField>
                        <div className="grid grid-cols-2 gap-3">
                            <FormField label="PPN (%)">
                                <input type="number" min="0" max="100" step="0.1" className={inputCls} value={form.data.tax_percent} onChange={(e) => form.setData('tax_percent', e.target.value)} />
                            </FormField>
                            <FormField label="Nilai PPN">
                                <input disabled className={`${inputCls} bg-slate-50`} value={formatRupiah(taxAmount)} />
                            </FormField>
                        </div>
                        <FormField label="Ongkos Kirim (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.shipping_cost} onChange={(e) => form.setData('shipping_cost', e.target.value)} />
                        </FormField>
                        <FormField label="Biaya Tambahan Lain (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.other_cost} onChange={(e) => form.setData('other_cost', e.target.value)} />
                        </FormField>
                        <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
                            <span className="text-sm font-bold text-slate-900">Grand Total</span>
                            <span className="text-xl font-extrabold text-indigo-600 tabular-nums">{formatRupiah(grandTotal)}</span>
                        </div>
                        <button type="submit" disabled={form.processing} className={`${btnPrimary} w-full py-2.5 mt-2`}>
                            {form.processing ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Pesanan'}
                        </button>
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}
