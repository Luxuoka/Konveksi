import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { btnPrimary, btnSecondary } from '../../Components/UI';
import { formatDate, formatRupiah } from '../../lib/format';

export default function OrderPrint({ order, company }) {
    const balance = Math.max(0, Number(order.total_amount) - Number(order.paid_amount));

    return (
        <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
            <Head title={`Invoice ${order.order_number}`} />

            <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between no-print">
                <Link href={`/sales/orders/${order.id}`} className={btnSecondary}>
                    <ArrowLeft className="h-4 w-4" /> Kembali
                </Link>
                <button type="button" onClick={() => window.print()} className={btnPrimary}>
                    <Printer className="h-4 w-4" /> Cetak / Simpan PDF
                </button>
            </div>

            <div className="print-area mx-auto max-w-4xl rounded-2xl bg-white p-10 shadow-sm border border-slate-200 text-slate-800">
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-6">
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900">{company?.company_name || 'KonveksiPro Apparel'}</h1>
                        <p className="text-xs text-slate-500 mt-0.5">{company?.company_tagline}</p>
                        <p className="text-xs text-slate-600 mt-2">{company?.company_address} {company?.company_city}</p>
                        <p className="text-xs text-slate-600">{company?.company_phone} {company?.company_email && `• ${company.company_email}`}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">INVOICE / NOTA PESANAN</p>
                        <p className="text-xl font-extrabold text-slate-900 mt-1">{order.order_number}</p>
                        <p className="text-xs text-slate-500 mt-1">Tanggal: {formatDate(order.order_date)}</p>
                        <p className="text-xs text-slate-500">Jatuh Tempo: {formatDate(order.due_date)}</p>
                    </div>
                </div>

                <div className="my-6 flex justify-between gap-6 text-sm">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Ditagihkan Kepada</p>
                        <p className="mt-1 font-bold text-slate-900">{order.customer?.name}</p>
                        {order.customer?.company_name && <p className="text-xs text-slate-600">{order.customer.company_name}</p>}
                        <p className="text-xs text-slate-600">{order.customer?.address}</p>
                        <p className="text-xs text-slate-600">{order.customer?.phone}</p>
                    </div>
                    {company?.bank_account_number && (
                        <div className="rounded-xl bg-slate-50 p-3 text-xs border border-slate-200">
                            <p className="font-bold text-slate-700">Informasi Pembayaran</p>
                            <p className="mt-1">{company.bank_name}</p>
                            <p className="font-mono font-bold text-slate-900">{company.bank_account_number}</p>
                            <p>a.n. {company.bank_account_holder}</p>
                        </div>
                    )}
                </div>

                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="border-y border-slate-300 bg-slate-50 text-left text-xs uppercase text-slate-600">
                            <th className="py-2.5 px-3">No</th>
                            <th className="py-2.5 px-3">Item / Deskripsi</th>
                            <th className="py-2.5 px-3">Size</th>
                            <th className="py-2.5 px-3 text-right">Qty</th>
                            <th className="py-2.5 px-3 text-right">Harga</th>
                            <th className="py-2.5 px-3 text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {order.items.map((it, i) => (
                            <tr key={it.id}>
                                <td className="py-3 px-3">{i + 1}</td>
                                <td className="py-3 px-3">
                                    <p className="font-semibold text-slate-900">{it.item_name}</p>
                                    {it.description && <p className="text-xs text-slate-500">{it.description}</p>}
                                </td>
                                <td className="py-3 px-3 text-xs">
                                    {it.size_breakdown ? Object.entries(it.size_breakdown).map(([k, v]) => `${k}:${v}`).join(', ') : '-'}
                                </td>
                                <td className="py-3 px-3 text-right tabular-nums">{it.qty} {it.unit}</td>
                                <td className="py-3 px-3 text-right tabular-nums">{formatRupiah(it.unit_price)}</td>
                                <td className="py-3 px-3 text-right font-semibold tabular-nums">{formatRupiah(it.subtotal)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="mt-6 flex justify-end">
                    <div className="w-72 space-y-1.5 text-sm">
                        <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="tabular-nums">{formatRupiah(order.subtotal)}</span></div>
                        {Number(order.discount_amount) > 0 && <div className="flex justify-between"><span className="text-slate-500">Diskon</span><span className="tabular-nums">-{formatRupiah(order.discount_amount)}</span></div>}
                        {Number(order.tax_amount) > 0 && <div className="flex justify-between"><span className="text-slate-500">PPN ({order.tax_percent}%)</span><span className="tabular-nums">{formatRupiah(order.tax_amount)}</span></div>}
                        {Number(order.shipping_cost) > 0 && <div className="flex justify-between"><span className="text-slate-500">Ongkos Kirim</span><span className="tabular-nums">{formatRupiah(order.shipping_cost)}</span></div>}
                        {Number(order.other_cost) > 0 && <div className="flex justify-between"><span className="text-slate-500">Biaya Lain</span><span className="tabular-nums">{formatRupiah(order.other_cost)}</span></div>}
                        <div className="border-t border-slate-900 pt-2 flex justify-between font-extrabold text-base">
                            <span>TOTAL</span><span className="tabular-nums">{formatRupiah(order.total_amount)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700 font-semibold">
                            <span>Terbayar</span><span className="tabular-nums">{formatRupiah(order.paid_amount)}</span>
                        </div>
                        <div className="flex justify-between text-rose-700 font-bold">
                            <span>Sisa Tagihan</span><span className="tabular-nums">{formatRupiah(balance)}</span>
                        </div>
                    </div>
                </div>

                {company?.invoice_footer && (
                    <div className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500 text-center">
                        {company.invoice_footer}
                    </div>
                )}
            </div>
        </div>
    );
}
