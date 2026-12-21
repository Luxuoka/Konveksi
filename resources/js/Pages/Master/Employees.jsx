import { Head, router, useForm, usePage } from '@inertiajs/react';
import { IdCard, Pencil, Plus, Trash2 } from 'lucide-react';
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
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, DIVISION_OPTIONS, formatDate, formatRupiah } from '../../lib/format';

export default function Employees({ employees, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [division, setDivision] = useState(filters?.division || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        name: '',
        division: 'sewing',
        position: '',
        phone: '',
        email: '',
        address: '',
        join_date: '',
        salary_type: 'bulanan',
        base_salary: '0',
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (e) => {
        setEditing(e);
        form.clearErrors();
        form.setData({
            name: e.name || '',
            division: e.division || 'sewing',
            position: e.position || '',
            phone: e.phone || '',
            email: e.email || '',
            address: e.address || '',
            join_date: e.join_date || '',
            salary_type: e.salary_type || 'bulanan',
            base_salary: e.base_salary ?? 0,
            is_active: Boolean(e.is_active),
        });
        setModalOpen(true);
    };

    const submit = (ev) => {
        ev.preventDefault();
        if (editing) {
            form.put(`/master/employees/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/employees', { onSuccess: () => setModalOpen(false) });
        }
    };

    const divLabel = (v) => DIVISION_OPTIONS.find((d) => d.value === v)?.label || v;

    return (
        <AppLayout>
            <Head title="Karyawan" />
            <PageHeader
                title="Master Data — Karyawan"
                subtitle="Data operator produksi, penjahit, QC, gudang, sales, dan admin."
                actions={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Karyawan</button>}
            />

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/master/employees', { search: v || undefined, division: division || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari nama, NIP, atau jabatan..."
                        className="flex-1"
                    />
                    <select
                        value={division}
                        onChange={(e) => {
                            setDivision(e.target.value);
                            router.get('/master/employees', { search: search || undefined, division: e.target.value || undefined }, { preserveState: true, replace: true });
                        }}
                        className={`${inputCls} sm:w-52`}
                    >
                        <option value="">Semua Divisi</option>
                        {DIVISION_OPTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                </div>

                {employees.data.length === 0 ? (
                    <EmptyState
                        icon={IdCard}
                        title="Belum ada data karyawan"
                        description="Tambahkan karyawan untuk penugasan operator printing, press, cutting, sewing, QC, dan packing."
                        action={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Karyawan</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>NIP</th>
                                        <th className={thCls}>Nama</th>
                                        <th className={thCls}>Divisi</th>
                                        <th className={thCls}>Jabatan</th>
                                        <th className={thCls}>Kontak</th>
                                        <th className={thCls}>Skema Gaji</th>
                                        <th className={thCls}>Tgl Masuk</th>
                                        <th className={thCls}>Status</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {employees.data.map((emp) => (
                                        <tr key={emp.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs text-slate-500`}>{emp.code}</td>
                                            <td className={`${tdCls} font-semibold text-slate-900`}>{emp.name}</td>
                                            <td className={tdCls}><span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">{divLabel(emp.division)}</span></td>
                                            <td className={tdCls}>{emp.position || '-'}</td>
                                            <td className={tdCls}>{emp.phone || '-'}</td>
                                            <td className={tdCls}>
                                                <p className="capitalize text-xs font-medium text-slate-700">{emp.salary_type}</p>
                                                <p className="text-xs text-slate-400 tabular-nums">{formatRupiah(emp.base_salary)}</p>
                                            </td>
                                            <td className={`${tdCls} whitespace-nowrap`}>{formatDate(emp.join_date)}</td>
                                            <td className={tdCls}><StatusBadge status={emp.is_active ? 'active' : 'inactive'} /></td>
                                            {canManage && (
                                                <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                    <button type="button" onClick={() => openEdit(emp)} className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></button>
                                                    <button type="button" onClick={() => setDeleting(emp)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={employees} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Karyawan' : 'Tambah Karyawan'}>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Nama Lengkap" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Divisi" required>
                            <select className={inputCls} value={form.data.division} onChange={(e) => form.setData('division', e.target.value)}>
                                {DIVISION_OPTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Jabatan">
                            <input className={inputCls} value={form.data.position} onChange={(e) => form.setData('position', e.target.value)} />
                        </FormField>
                        <FormField label="No. HP">
                            <input className={inputCls} value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                        </FormField>
                        <FormField label="Skema Gaji" required>
                            <select className={inputCls} value={form.data.salary_type} onChange={(e) => form.setData('salary_type', e.target.value)}>
                                <option value="bulanan">Bulanan</option>
                                <option value="harian">Harian</option>
                                <option value="borongan">Borongan</option>
                            </select>
                        </FormField>
                        <FormField label="Gaji Pokok / Tarif (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.base_salary} onChange={(e) => form.setData('base_salary', e.target.value)} />
                        </FormField>
                        <FormField label="Tanggal Masuk">
                            <input type="date" className={inputCls} value={form.data.join_date} onChange={(e) => form.setData('join_date', e.target.value)} />
                        </FormField>
                        <FormField label="Email">
                            <input type="email" className={inputCls} value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                        </FormField>
                        <FormField label="Alamat" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
                        </FormField>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/master/employees/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus karyawan "${deleting?.name}"?`}
            />
        </AppLayout>
    );
}
