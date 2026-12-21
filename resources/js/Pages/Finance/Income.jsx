import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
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
    StatCard,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatRupiah, todayISO } from '../../lib/format';

export default function FinanceIncome({ transactions, totalIncome, categoryLabels, salesOrders, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'finance', 'manage');

    const [from, setFrom] = useState(filters?.from || '');
    const [to, setTo] = useState(filters?.to || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        type: 'income',
        category: 'other_income',
        transaction_date: todayISO(),
        amount: '',
        method: 'transfer',
        sales_order_id: '',
        reference_no: '',
        description: '',
        proof: null,
    });

    const applyFilter = (f, t) => {
        router.get('/finance/income', { from: f || undefined, to: t || undefined }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout>
            <Head title="Keuangan — Income" />
            <PageHeader
                title="Keuangan — Income (Pemasukan)"
                subtitle="Pemasukan usaha dari penjualan konveksi, jasa printing, dan pendapatan lain-lain."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Pemasukan</button>}
            />

            <div className="mb-5 max-w-sm">
                <StatCard label="Total Income" value={formatRupiah(totalIncome)} icon={TrendingUp} tone="emerald" />
            </div>

            <div className={cardCls}>
                <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
                    <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); applyFilter(e.target.value, to); }} className={`${inputCls} w-44`} />
                    <input type="date" value={to} onChange={(e) => { setTo(e.target.value); applyFilter(from, e.target.value); }} className={`${inputCls} w-44`} />
                </div>

                {transactions.data.length === 0 ? (
                    <EmptyState icon={TrendingUp} title="Belum ada pemasukan" description="Pembayaran pesanan yang terverifikasi akan otomatis tercatat di sini." />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Transaksi</th>
                                        <th className={thCls}>Tanggal</th>
                                        <th className={thCls}>Kategori</th>
                                        <th className={thCls}>Keterangan</th>
                                        <th className={thCls}>Metode</th>
                                        <th className={`${thCls} text-right`}>Nominal</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {transactions.data.map((t) => (
                                        <tr key={t.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs`}>{t.transaction_number}</td>
                                            <td className={`${tdCls} whitespace-nowrap`}>{formatDate(t.transaction_date)}</td>
                                            <td className={tdCls}><span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{categoryLabels[t.category] || t.category}</span></td>
                                            <td className={tdCls}>{t.description}</td>
                                            <td className={`${tdCls} capitalize`}>{t.method}</td>
                                            <td className={`${tdCls} text-right font-bold tabular-nums text-emerald-600`}>{formatRupiah(t.amount)}</td>
                                            {canManage && (
                                                <td className={`${tdCls} text-right`}>
                                                    {!t.sales_payment_id && (
                                                        <button type="button" onClick={() => setDeleting(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={transactions} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Pemasukan Lain" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/finance/transactions', { forceFormData: true, onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Kategori" required>
                            <select className={inputCls} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                <option value="sales">Penjualan Konveksi</option>
                                <option value="printing_service">Jasa Printing</option>
                                <option value="other_income">Pendapatan Lain-lain</option>
                            </select>
                        </FormField>
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={form.data.transaction_date} onChange={(e) => form.setData('transaction_date', e.target.value)} />
                        </FormField>
                        <FormField label="Nominal (Rp)" required error={form.errors.amount}>
                            <input type="number" min="1" className={inputCls} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} />
                        </FormField>
                        <FormField label="Metode" required>
                            <select className={inputCls} value={form.data.method} onChange={(e) => form.setData('method', e.target.value)}>
                                <option value="transfer">Transfer Bank</option>
                                <option value="tunai">Tunai</option>
                                <option value="qris">QRIS</option>
                                <option value="lainnya">Lainnya</option>
                            </select>
                        </FormField>
                    </div>
                    <FormField label="Hubungkan Order (Opsional)">
                        <select className={inputCls} value={form.data.sales_order_id} onChange={(e) => form.setData('sales_order_id', e.target.value)}>
                            <option value="">— Tidak Terkait —</option>
                            {salesOrders.map((s) => <option key={s.id} value={s.id}>{s.order_number} — {s.customer?.name}</option>)}
                        </select>
                    </FormField>
                    <FormField label="Keterangan" required error={form.errors.description}>
                        <input className={inputCls} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/finance/transactions/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus transaksi ${deleting?.transaction_number}?`}
            />
        </AppLayout>
    );
}
