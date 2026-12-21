import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { btnPrimary, btnSecondary } from '../../Components/UI';
import { formatDate } from '../../lib/format';

export default function PackingPrint({ packingList, company }) {
    return (
        <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
            <Head title={`Packing List ${packingList.packing_number}`} />
            <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between no-print">
                <Link href="/packing" className={btnSecondary}><ArrowLeft className="h-4 w-4" /> Kembali</Link>
                <button type="button" onClick={() => window.print()} className={btnPrimary}><Printer className="h-4 w-4" /> Cetak Packing List</button>
            </div>
            <div className="print-area mx-auto max-w-4xl rounded-2xl bg-white p-10 shadow-sm border border-slate-200 text-slate-800">
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
                    <div>
                        <h1 className="text-2xl font-extrabold">{company?.company_name || 'KonveksiPro Apparel'}</h1>
                        <p className="text-xs text-slate-500 mt-1">{company?.company_address} {company?.company_city}</p>
                        <p className="text-xs text-slate-500">{company?.company_phone}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">PACKING LIST</p>
                        <p className="text-xl font-extrabold mt-1">{packingList.packing_number}</p>
                        <p className="text-xs text-slate-500">Tanggal: {formatDate(packingList.packing_date)}</p>
                    </div>
                </div>
                <div className="my-5 grid grid-cols-2 gap-4 text-xs">
                    <div>
                        <p className="text-slate-400 font-bold uppercase">Pelanggan</p>
                        <p className="font-bold text-sm mt-1">{packingList.customer?.name || '-'}</p>
                        <p>{packingList.customer?.address}</p>
                        <p>{packingList.customer?.phone}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                        <p>Ref Order: <strong>{packingList.sales_order?.order_number || '-'}</strong></p>
                        <p>Total Koli: <strong>{packingList.total_boxes} koli</strong></p>
                        <p>Total Qty: <strong>{packingList.total_qty} pcs</strong></p>
                        <p>Berat / Dimensi: <strong>{packingList.total_weight_kg} kg</strong> {packingList.dimensions && `(${packingList.dimensions})`}</p>
                    </div>
                </div>
                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="border-y border-slate-300 bg-slate-50 text-left text-xs uppercase">
                            <th className="py-2 px-3">Koli #</th>
                            <th className="py-2 px-3">Nama Barang</th>
                            <th className="py-2 px-3">Size</th>
                            <th className="py-2 px-3 text-right">Qty</th>
                            <th className="py-2 px-3">Catatan</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {packingList.items.map((it) => (
                            <tr key={it.id}>
                                <td className="py-2.5 px-3 font-semibold">Koli {it.box_no}</td>
                                <td className="py-2.5 px-3">{it.item_name}</td>
                                <td className="py-2.5 px-3 text-xs">{it.size_label || '-'}</td>
                                <td className="py-2.5 px-3 text-right font-bold tabular-nums">{it.qty} pcs</td>
                                <td className="py-2.5 px-3 text-xs text-slate-500">{it.notes || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="mt-12 grid grid-cols-2 gap-8 text-center text-xs">
                    <div><p className="font-semibold">Petugas Packing</p><div className="h-16" /><p className="border-t border-slate-400 pt-1 mx-8">{packingList.packer?.name || '( ........................ )'}</p></div>
                    <div><p className="font-semibold">Pemeriksa / QC Gudang</p><div className="h-16" /><p className="border-t border-slate-400 pt-1 mx-8">( ........................ )</p></div>
                </div>
            </div>
        </div>
    );
}
