import { Head, Link } from '@inertiajs/react';
import { FileText, Printer } from 'lucide-react';
import { cardCls, EmptyState, PageHeader, Pagination, StatusBadge, tdCls, thCls } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { formatDate } from '../../lib/format';

export default function SuratJalan({ orders }) {
    return (
        <AppLayout>
            <Head title="Surat Jalan" />
            <PageHeader
                title="Pengiriman — Surat Jalan"
                subtitle="Daftar dokumen resmi Surat Jalan yang siap dicetak beserta kolom tanda tangan."
            />

            <div className={cardCls}>
                {orders.data.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title="Belum ada Surat Jalan"
                        description="Surat Jalan akan dibuat otomatis saat Anda menerbitkan Delivery Order."
                        action={<Link href="/shipping/delivery-orders" className="text-sm font-semibold text-indigo-600 hover:underline">Buka Delivery Order →</Link>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Surat Jalan</th>
                                        <th className={thCls}>No. DO</th>
                                        <th className={thCls}>Penerima</th>
                                        <th className={thCls}>Tanggal Kirim</th>
                                        <th className={thCls}>Kurir / Supir</th>
                                        <th className={thCls}>Status</th>
                                        <th className={`${thCls} text-right`}>Cetak</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {orders.data.map((o) => (
                                        <tr key={o.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs font-bold text-indigo-600`}>{o.surat_jalan_number}</td>
                                            <td className={`${tdCls} font-mono text-xs text-slate-600`}>{o.do_number}</td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{o.recipient_name}</p>
                                                <p className="text-xs text-slate-400">{o.customer?.name || ''}</p>
                                            </td>
                                            <td className={tdCls}>{formatDate(o.ship_date)}</td>
                                            <td className={tdCls}>{o.courier || o.driver_name || '-'}</td>
                                            <td className={tdCls}><StatusBadge status={o.status} /></td>
                                            <td className={`${tdCls} text-right`}>
                                                <Link href={`/shipping/surat-jalan/${o.id}/print`} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
                                                    <Printer className="h-3.5 w-3.5" /> Cetak SJ
                                                </Link>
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
        </AppLayout>
    );
}
