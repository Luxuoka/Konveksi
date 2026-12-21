import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { btnPrimary, btnSecondary, cardCls, FormField, inputCls, Modal, PageHeader } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, todayISO } from '../../lib/format';

const COLOR_MAP = {
    indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    violet: 'bg-violet-100 text-violet-800 border-violet-200',
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    rose: 'bg-rose-100 text-rose-800 border-rose-200',
};

const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function CalendarIndex({ month, year, events }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'calendar', 'manage');

    const [modalOpen, setModalOpen] = useState(false);
    const [selectedDay, setSelectedDay] = useState(todayISO());

    const form = useForm({
        title: '',
        category: 'meeting',
        event_date: todayISO(),
        start_time: '',
        color: 'indigo',
        description: '',
    });

    const goMonth = (delta) => {
        const d = new Date(year, month - 1 + delta, 1);
        router.get('/calendar', { month: d.getMonth() + 1, year: d.getFullYear() });
    };

    const grid = useMemo(() => {
        const firstDay = new Date(year, month - 1, 1);
        const startOffset = firstDay.getDay();
        const daysInMonth = new Date(year, month, 0).getDate();
        const cells = [];

        for (let i = startOffset - 1; i >= 0; i--) {
            const d = new Date(year, month - 1, -i);
            cells.push({ date: d, inMonth: false });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({ date: new Date(year, month - 1, d), inMonth: true });
        }
        while (cells.length % 7 !== 0) {
            const nextIdx = cells.length - startOffset - daysInMonth + 1;
            cells.push({ date: new Date(year, month, nextIdx), inMonth: false });
        }
        return cells;
    }, [month, year]);

    const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const eventsByDate = useMemo(() => {
        const map = {};
        (events || []).forEach((ev) => {
            if (!map[ev.date]) map[ev.date] = [];
            map[ev.date].push(ev);
        });
        return map;
    }, [events]);

    const openAdd = (dateStr) => {
        form.setData({ ...form.data, event_date: dateStr });
        setModalOpen(true);
    };

    const selectedEvents = eventsByDate[selectedDay] || [];
    const today = todayISO();

    return (
        <AppLayout>
            <Head title="Kalender" />
            <PageHeader
                title="Kalender Produksi & Jadwal"
                subtitle="Gabungan otomatis deadline pesanan, SPK produksi, jadwal pengiriman, dan agenda manual."
                actions={canManage && <button type="button" onClick={() => openAdd(selectedDay)} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Agenda</button>}
            />

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
                <div className={`${cardCls} xl:col-span-3 overflow-hidden`}>
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <h2 className="text-base font-bold text-slate-900">
                            {MONTHS[month - 1]} {year}
                        </h2>
                        <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => goMonth(-1)} className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50"><ChevronLeft className="h-4 w-4" /></button>
                            <button type="button" onClick={() => router.get('/calendar')} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">Hari Ini</button>
                            <button type="button" onClick={() => goMonth(1)} className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50"><ChevronRight className="h-4 w-4" /></button>
                        </div>
                    </div>

                    <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/80 text-center">
                        {DAYS.map((d) => (
                            <div key={d} className="py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">{d}</div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                        {grid.map(({ date, inMonth }, idx) => {
                            const iso = toISO(date);
                            const dayEvents = eventsByDate[iso] || [];
                            const isToday = iso === today;
                            const isSelected = iso === selectedDay;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setSelectedDay(iso)}
                                    className={`min-h-[96px] p-2 text-left align-top transition ${
                                        isSelected ? 'bg-indigo-50/60 ring-2 ring-inset ring-indigo-500' : inMonth ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/50 text-slate-400'
                                    }`}
                                >
                                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${isToday ? 'bg-indigo-600 text-white' : ''}`}>
                                        {date.getDate()}
                                    </span>
                                    <div className="mt-1 space-y-1">
                                        {dayEvents.slice(0, 3).map((ev) => (
                                            <div key={ev.id} className={`truncate rounded border px-1.5 py-0.5 text-[10px] font-semibold ${COLOR_MAP[ev.color] || COLOR_MAP.indigo}`}>
                                                {ev.title}
                                            </div>
                                        ))}
                                        {dayEvents.length > 3 && (
                                            <p className="text-[10px] font-semibold text-slate-500">+{dayEvents.length - 3} lainnya</p>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Agenda panel */}
                <div className={`${cardCls} p-5 flex flex-col`}>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                        <div className="flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 text-indigo-600" />
                            <h3 className="text-sm font-bold text-slate-900">Agenda {selectedDay}</h3>
                        </div>
                        {canManage && (
                            <button type="button" onClick={() => openAdd(selectedDay)} className="text-xs font-semibold text-indigo-600 hover:underline">
                                + Tambah
                            </button>
                        )}
                    </div>

                    {selectedEvents.length === 0 ? (
                        <p className="py-10 text-center text-xs text-slate-400">Tidak ada agenda di tanggal ini.</p>
                    ) : (
                        <div className="space-y-2.5 flex-1">
                            {selectedEvents.map((ev) => (
                                <div key={ev.id} className={`rounded-xl border p-3 ${COLOR_MAP[ev.color] || COLOR_MAP.indigo}`}>
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="text-xs font-bold">{ev.title}</p>
                                        {ev.source === 'manual' && canManage && (
                                            <button type="button" onClick={() => router.delete(`/calendar/events/${ev.raw_id}`)} className="opacity-70 hover:opacity-100">
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    {ev.time && <p className="text-[11px] opacity-80 mt-0.5">Pukul {ev.time}</p>}
                                    {ev.description && <p className="text-[11px] opacity-85 mt-1">{ev.description}</p>}
                                    {ev.href && (
                                        <Link href={ev.href} className="mt-1.5 inline-block text-[11px] font-bold underline">
                                            Buka Detail →
                                        </Link>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="mt-6 border-t border-slate-100 pt-3 flex flex-wrap gap-2 text-[10px] font-semibold">
                        <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800">Deadline SO</span>
                        <span className="rounded bg-violet-100 px-2 py-0.5 text-violet-800">SPK Produksi</span>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">Pengiriman DO</span>
                        <span className="rounded bg-indigo-100 px-2 py-0.5 text-indigo-800">Agenda Manual</span>
                    </div>
                </div>
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Agenda Kalender" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/calendar/events', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <FormField label="Judul Agenda" required error={form.errors.title}>
                        <input className={inputCls} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} />
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Kategori" required>
                            <select className={inputCls} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                <option value="meeting">Meeting Pelanggan</option>
                                <option value="production">Jadwal Produksi</option>
                                <option value="deadline">Deadline</option>
                                <option value="shipping">Pengiriman</option>
                                <option value="payment">Jatuh Tempo Bayar</option>
                                <option value="maintenance">Maintenance Mesin</option>
                                <option value="holiday">Hari Libur</option>
                                <option value="other">Lainnya</option>
                            </select>
                        </FormField>
                        <FormField label="Warna Label">
                            <select className={inputCls} value={form.data.color} onChange={(e) => form.setData('color', e.target.value)}>
                                <option value="indigo">Indigo</option>
                                <option value="blue">Biru</option>
                                <option value="violet">Ungu</option>
                                <option value="emerald">Hijau</option>
                                <option value="amber">Kuning / Oranye</option>
                                <option value="rose">Merah</option>
                            </select>
                        </FormField>
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={form.data.event_date} onChange={(e) => form.setData('event_date', e.target.value)} />
                        </FormField>
                        <FormField label="Jam (Opsional)">
                            <input type="time" className={inputCls} value={form.data.start_time} onChange={(e) => form.setData('start_time', e.target.value)} />
                        </FormField>
                    </div>
                    <FormField label="Keterangan">
                        <textarea rows={2} className={inputCls} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan Agenda</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
