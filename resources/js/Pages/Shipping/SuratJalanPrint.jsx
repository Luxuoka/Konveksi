import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { btnPrimary, btnSecondary } from '../../Components/UI';
import { formatDate } from '../../lib/format';

export default function SuratJalanPrint({ deliveryOrder: d, company }) {
    const items = d.packing_list?.items?.length
        ? d.packing_list.items.map((it) => ({ name: it.item_name, spec: it.size_label || `Koli ${it.box_no}`, qty: it.qty, unit: 'pcs', notes: it.notes }))
        : (d.sales_order?.items || []).map((it) => ({
              name: it.item_name,
              spec: it.size_breakdown ? Object.entries(it.size_breakdown).map(([k, v]) => `${k}:${v}`).join(', ') : '-',
              qty: it.qty,
              unit: it.unit,
              notes: it.description,
          }));

    return (
        <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
            <Head title={`Surat Jalan ${d.surat_jalan_number}`} />
            <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between no-print">
                <Link href="/shipping/surat-jalan" className={btnSecondary}><ArrowLeft className="h-4 w-4" /> Kembali</Link>
                <button type="button" onClick={() => window.print()} className={btnPrimary}><Printer className="h-4 w-4" /> Cetak Surat Jalan</button>
            </div>
            <div className="print-area mx-auto max-w-4xl rounded-2xl bg-white p-10 shadow-sm border border-slate-200 text-slate-800">
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
                    <div>
                        <h1 className="text-2xl font-extrabold">{company?.company_name || 'KonveksiPro Apparel'}</h1>
                        <p className="text-xs text-slate-500 mt-0.5">{company?.company_tagline}</p>
                        <p className="text-xs text-slate-600 mt-2">{company?.company_address} {company?.company_city}</p>
                        <p className="text-xs text-slate-600">{company?.company_phone}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">SURAT JALAN</p>
                        <p className="text-xl font-extrabold mt-1">{d.surat_jalan_number}</p>
                        <p className="text-xs text-slate-500">DO: {d.do_number}</p>
                        <p className="text-xs text-slate-500">Tanggal: {formatDate(d.ship_date)}</p>
                    </div>
                </div>

                <div className="my-6 grid grid-cols-2 gap-6 text-xs">
                    <div>
                        <p className="font-bold uppercase text-slate-400">Kepada Yth.</p>
                        <p className="text-sm font-bold text-slate-900 mt-1">{d.recipient_name}</p>
                        <p className="mt-0.5">{d.shipping_address}</p>
                        {d.recipient_phone && <p className="mt-0.5">Telp: {d.recipient_phone}</p>}
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                        <p>Ref Order: <strong>{d.sales_order?.order_number || '-'}</strong></p>
                        <p>Packing List: <strong>{d.packing_list?.packing_number || '-'}</strong> ({d.packing_list?.total_boxes || 1} koli)</p>
                        <p>Kurir / Ekspedisi: <strong>{d.courier || '-'}</strong></p>
                        <p>Supir / Resi: <strong>{d.driver_name || '-'} / {d.tracking_number || '-'}</strong></p>
                    </div>
                </div>

                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="border-y border-slate-300 bg-slate-50 text-left text-xs uppercase">
                            <th className="py-2.5 px-3">No</th>
                            <th className="py-2.5 px-3">Nama Barang</th>
                            <th className="py-2.5 px-3">Size / Keterangan</th>
                            <th className="py-2.5 px-3 text-right">Qty</th>
                            <th className="py-2.5 px-3">Catatan</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {items.length === 0 ? (
                            <tr><td colSpan="5" className="py-4 px-3 text-center text-slate-400">Sesuai lampiran packing list / pesanan</td></tr>
                        ) : (
                            items.map((it, i) => (
                                <tr key={i}>
                                    <td className="py-2.5 px-3">{i + 1}</td>
                                    <td className="py-2.5 px-3 font-medium">{it.name}</td>
                                    <td className="py-2.5 px-3 text-xs">{it.spec}</td>
                                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">{it.qty} {it.unit}</td>
                                    <td className="py-2.5 px-3 text-xs text-slate-500">{it.notes || '-'}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                <p className="mt-6 text-xs text-slate-600 italic">{company?.surat_jalan_footer || 'Barang telah diterima dalam kondisi baik dan lengkap.'}</p>

                <div className="mt-10 grid grid-cols-3 gap-6 text-center text-xs">
                    <div><p className="font-semibold">Pengirim,</p><div className="h-16" /><p className="border-t border-slate-400 pt-1 mx-4">( ........................ )</p></div>
                    <div><p className="font-semibold">Kurir / Supir,</p><div className="h-16" /><p className="border-t border-slate-400 pt-1 mx-4">{d.driver_name || '( ........................ )'}</p></div>
                    <div><p className="font-semibold">Penerima,</p><div className="h-16" /><p className="border-t border-slate-400 pt-1 mx-4">( ........................ )</p></div>
                </div>
            </div>
        </div>
    );
}
