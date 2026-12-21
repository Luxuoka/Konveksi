import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { btnPrimary, btnSecondary } from '../../Components/UI';
import { formatDate, STAGE_LABELS } from '../../lib/format';

export default function SpkPrint({ spk, company }) {
    return (
        <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
            <Head title={`SPK ${spk.spk_number}`} />
            <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between no-print">
                <Link href="/production" className={btnSecondary}><ArrowLeft className="h-4 w-4" /> Kembali</Link>
                <button type="button" onClick={() => window.print()} className={btnPrimary}><Printer className="h-4 w-4" /> Cetak SPK</button>
            </div>
            <div className="print-area mx-auto max-w-4xl rounded-2xl bg-white p-10 shadow-sm border border-slate-200 text-slate-800">
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
                    <div>
                        <h1 className="text-2xl font-extrabold">{company?.company_name || 'KonveksiPro Apparel'}</h1>
                        <p className="text-xs text-slate-500 mt-1">{company?.company_address} {company?.company_city}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">SURAT PERINTAH KERJA (SPK)</p>
                        <p className="text-xl font-extrabold mt-1">{spk.spk_number}</p>
                        <p className="text-xs text-slate-500">Ref SO: {spk.sales_order?.order_number || '-'}</p>
                    </div>
                </div>

                <div className="my-5 grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl bg-slate-50 p-4 text-xs border border-slate-200">
                    <div><p className="text-slate-400">Pelanggan</p><p className="font-bold mt-0.5">{spk.customer?.name || '-'}</p></div>
                    <div><p className="text-slate-400">Target Qty</p><p className="font-bold mt-0.5">{spk.target_qty} pcs</p></div>
                    <div><p className="text-slate-400">Mulai / Deadline</p><p className="font-bold mt-0.5">{formatDate(spk.start_date)} – {formatDate(spk.due_date)}</p></div>
                    <div><p className="text-slate-400">Prioritas / Tahap</p><p className="font-bold mt-0.5 uppercase">{spk.priority} • {STAGE_LABELS[spk.current_stage] || spk.current_stage}</p></div>
                </div>

                <p className="text-sm font-bold mb-2">{spk.title}</p>
                {spk.notes && <p className="text-xs text-slate-600 mb-5 rounded-lg border border-slate-200 p-3">{spk.notes}</p>}

                {spk.sales_order?.items?.length > 0 && (
                    <table className="w-full text-sm border-collapse mb-8">
                        <thead>
                            <tr className="border-y border-slate-300 bg-slate-50 text-left text-xs uppercase text-slate-600">
                                <th className="py-2 px-3">Item</th>
                                <th className="py-2 px-3">Rincian Size</th>
                                <th className="py-2 px-3 text-right">Qty</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {spk.sales_order.items.map((it) => (
                                <tr key={it.id}>
                                    <td className="py-2.5 px-3 font-medium">{it.item_name}</td>
                                    <td className="py-2.5 px-3 text-xs">{it.size_breakdown ? Object.entries(it.size_breakdown).map(([k, v]) => `${k}:${v}`).join('  |  ') : '-'}</td>
                                    <td className="py-2.5 px-3 text-right font-bold">{it.qty} {it.unit}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Checklist Tahap Produksi</h3>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
                    {['Printing', 'Press', 'Cutting', 'Sewing', 'Finishing', 'QC'].map((t) => (
                        <div key={t} className="rounded-lg border border-slate-300 p-3">
                            <p className="font-bold">{t}</p>
                            <div className="h-10" />
                            <p className="text-[10px] text-slate-400 border-t border-slate-200 pt-1">Paraf / Tgl</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
