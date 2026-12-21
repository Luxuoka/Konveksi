import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, Wallet } from 'lucide-react';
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
    StatCard,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatRupiah, todayISO } from '../../lib/format';

export default function FinancePayments({ transactions, summary, categoryLabels, suppliers, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'finance', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [type, setType] = useState(filters?.type || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        type: 'expense',
        category: 'other_expense',
        transaction_date: todayISO(),
        amount: '',
        method: 'transfer',
        supplier_id: '',
        reference_no: '',
        description: '',
    });

    const apply = (s, t) => router.get('/finance/payments', { search: s || undefined, type: t || undefined }, { preserveState: true, replace: true });

    return (
        <AppLayout>
            <Head title="Keuangan — Payment" />
            <PageHeader
                title="Keuangan — Payment (Arus Kas)"
                subtitle="Buku kas terpadu seluruh uang masuk dan pengeluaran operasional usaha."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Catat Transaksi Kas</button>}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <StatCard label="Total Uang Masuk" value={formatRupiah(summary.totalIn)} icon={ArrowDownLeft} tone="emerald" />
                <StatCard label="Total Uang Keluar" value={formatRupiah(summary.totalOut)} icon={ArrowUpRight} tone="rose" />
                <StatCard label="Arus Kas Bersih" value={formatRupiah(summary.netCashflow)} icon={Wallet} tone={summary.netCashflow >= 0 ? 'indigo' : 'rose'} />
            </div>

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput value={search} onChange={(v) => { setSearch(v); apply(v, type); }} placeholder="Cari transaksi..." className="flex-1" />
                    <select value={type} onChange={(e) => { setType(e.target.value); apply(search, e.target.value); }} className={`${inputCls} sm:w-44`}>
                        <option value="">Semua Tipe</option>
                        <option value="income">Uang Masuk</option>
                        <option value="expense">Uang Keluar</option>
                    </select>
                </div>

                {transactions.data.length === 0 ? (
                    <EmptyState icon={Wallet} title="Belum ada transaksi kas" description="Catat pengeluaran operasional atau penerimaan pembayaran untuk memantau arus kas." />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Transaksi</th>
                                        <th className={thCls}>Tanggal</th>
                                        <th className={thCls}>Tipe</th>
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
                                            <td className={tdCls}><StatusBadge status={t.type} /></td>
                                            <td className={tdCls}>{categoryLabels[t.category] || t.category}</td>
                                            <td className={tdCls}>{t.description}</td>
                                            <td className={`${tdCls} capitalize`}>{t.method}</td>
                                            <td className={`${tdCls} text-right font-bold tabular-nums ${t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                {t.type === 'income' ? '+' : '-'}{formatRupiah(t.amount)}
                                            </td>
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

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Catat Transaksi Kas" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/finance/transactions', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Tipe" required>
                            <select className={inputCls} value={form.data.type} onChange={(e) => form.setData({ ...form.data, type: e.target.value, category: e.target.value === 'income' ? 'other_income' : 'other_expense' })}>
                                <option value="income">Pemasukan</option>
                                <option value="expense">Pengeluaran</option>
                            </select>
                        </FormField>
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={form.data.transaction_date} onChange={(e) => form.setData('transaction_date', e.target.value)} />
                        </FormField>
                        <FormField label="Kategori" required>
                            <select className={inputCls} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                {form.data.type === 'income' ? (
                                    <>
                                        <option value="sales">Penjualan Konveksi</option>
                                        <option value="printing_service">Jasa Printing</option>
                                        <option value="other_income">Pendapatan Lain-lain</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="salary">Gaji Karyawan / Admin</option>
                                        <option value="rent">Sewa Tempat</option>
                                        <option value="utilities">Listrik, Air & Internet</option>
                                        <option value="marketing">Iklan & Marketing</option>
                                        <option value="shipping">Ongkos Kirim</option>
                                        <option value="material_purchase">Pembelian Material</option>
                                        <option value="other_expense">Biaya Operasional Lain</option>
                                    </>
                                )}
                            </select>
                        </FormField>
                        <FormField label="Nominal (Rp)" required>
                            <input type="number" min="1" className={inputCls} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} />
                        </FormField>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Metode">
                            <select className={inputCls} value={form.data.method} onChange={(e) => form.setData('method', e.target.value)}>
                                <option value="transfer">Transfer Bank</option>
                                <option value="tunai">Tunai</option>
                                <option value="qris">QRIS</option>
                                <option value="giro">Giro</option>
                                <option value="lainnya">Lainnya</option>
                            </select>
                        </FormField>
                        <FormField label="Supplier (Opsional)">
                            <select className={inputCls} value={form.data.supplier_id} onChange={(e) => form.setData('supplier_id', e.target.value)}>
                                <option value="">— Opsional —</option>
                                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </FormField>
                    </div>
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
