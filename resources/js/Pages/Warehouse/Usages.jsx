import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowUpFromLine, Plus, Trash2 } from 'lucide-react';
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
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatNumber, formatRupiah, todayISO } from '../../lib/format';

export default function WarehouseUsages({ usages, materials, productionOrders, employees, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'warehouse', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        material_id: materials[0]?.id || '',
        production_order_id: '',
        received_by: '',
        usage_date: todayISO(),
        qty: '',
        notes: '',
    });

    const selectedMaterial = materials.find((m) => String(m.id) === String(form.data.material_id));

    return (
        <AppLayout>
            <Head title="Gudang — Pemakaian Material" />
            <PageHeader
                title="Gudang — Pemakaian Material"
                subtitle="Catat pengeluaran bahan untuk SPK produksi. Otomatis mengurangi stok & menambah Biaya HPP."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Catat Pemakaian</button>}
            />

            <div className={cardCls}>
                <div className="border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/warehouse/usages', { search: v || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari no. pemakaian atau nama material..."
                        className="max-w-md"
                    />
                </div>

                {usages.data.length === 0 ? (
                    <EmptyState
                        icon={ArrowUpFromLine}
                        title="Belum ada pemakaian material"
                        description="Pengeluaran kain, tinta, atau kertas sublim untuk produksi akan dicatat di sini dan otomatis masuk HPP."
                        action={canManage && materials.length > 0 && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Catat Pemakaian</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Dokumen</th>
                                        <th className={thCls}>Tanggal</th>
                                        <th className={thCls}>Material</th>
                                        <th className={thCls}>SPK / Order</th>
                                        <th className={thCls}>Qty Pakai</th>
                                        <th className={thCls}>Total Biaya (HPP)</th>
                                        <th className={thCls}>Penerima</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {usages.data.map((u) => (
                                        <tr key={u.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs font-semibold`}>{u.usage_number}</td>
                                            <td className={`${tdCls} whitespace-nowrap`}>{formatDate(u.usage_date)}</td>
                                            <td className={tdCls}>{u.material?.name}</td>
                                            <td className={tdCls}>{u.production_order ? <span className="font-mono text-xs text-indigo-600">{u.production_order.spk_number}</span> : <span className="text-xs text-slate-400">Umum</span>}</td>
                                            <td className={`${tdCls} font-bold tabular-nums`}>{formatNumber(u.qty)} {u.material?.unit}</td>
                                            <td className={`${tdCls} font-semibold tabular-nums text-rose-600`}>{formatRupiah(u.total_cost)}</td>
                                            <td className={tdCls}>{u.receiver?.name || '-'}</td>
                                            {canManage && (
                                                <td className={`${tdCls} text-right`}>
                                                    <button type="button" onClick={() => setDeleting(u)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Batalkan & Kembalikan Stok">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={usages} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Catat Pemakaian Material" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/warehouse/usages', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <FormField label="Material" required error={form.errors.material_id}>
                        <select className={inputCls} value={form.data.material_id} onChange={(e) => form.setData('material_id', e.target.value)}>
                            <option value="">— Pilih Material —</option>
                            {materials.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.name} (Stok: {formatNumber(m.current_stock)} {m.unit})
                                </option>
                            ))}
                        </select>
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label={`Qty Pakai ${selectedMaterial ? `(${selectedMaterial.unit})` : ''}`} required error={form.errors.qty}>
                            <input type="number" step="0.01" min="0.01" className={inputCls} value={form.data.qty} onChange={(e) => form.setData('qty', e.target.value)} />
                        </FormField>
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={form.data.usage_date} onChange={(e) => form.setData('usage_date', e.target.value)} />
                        </FormField>
                    </div>
                    {selectedMaterial && Number(form.data.qty) > 0 && (
                        <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-800">
                            Estimasi biaya HPP: <strong>{formatRupiah(Number(form.data.qty) * Number(selectedMaterial.unit_cost))}</strong>
                        </div>
                    )}
                    <FormField label="Untuk SPK Produksi (Opsional)">
                        <select className={inputCls} value={form.data.production_order_id} onChange={(e) => form.setData('production_order_id', e.target.value)}>
                            <option value="">— Pemakaian Umum —</option>
                            {productionOrders.map((p) => <option key={p.id} value={p.id}>{p.spk_number} — {p.title}</option>)}
                        </select>
                    </FormField>
                    <FormField label="Diterima oleh (Karyawan)">
                        <select className={inputCls} value={form.data.received_by} onChange={(e) => form.setData('received_by', e.target.value)}>
                            <option value="">— Opsional —</option>
                            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                        </select>
                    </FormField>
                    <FormField label="Catatan">
                        <textarea rows={2} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan Pemakaian</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/warehouse/usages/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                title="Batalkan Pemakaian Material?"
                confirmText="Ya, Batalkan"
                message={`Batalkan ${deleting?.usage_number}? Stok akan dikembalikan dan catatan HPP terkait akan dihapus.`}
            />
        </AppLayout>
    );
}
