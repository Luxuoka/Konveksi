import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import {
    btnPrimary,
    btnSecondary,
    cardCls,
    ConfirmModal,
    FormField,
    inputCls,
    Modal,
    PageHeader,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDateTime } from '../../lib/format';

export default function UsersRoles({ users, roles, employees, modules }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [tab, setTab] = useState('users');
    const [userModal, setUserModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [roleModal, setRoleModal] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const buildEmptyPerms = () => {
        const p = {};
        Object.keys(modules).forEach((m) => {
            p[m] = { view: m === 'dashboard', manage: false };
        });
        return p;
    };

    const userForm = useForm({
        name: '',
        email: '',
        phone: '',
        role_id: roles[0]?.id || '',
        employee_id: '',
        password: '',
        is_active: true,
    });

    const roleForm = useForm({
        name: '',
        description: '',
        permissions: buildEmptyPerms(),
    });

    const openCreateUser = () => {
        setEditingUser(null);
        userForm.reset();
        userForm.setData('role_id', roles[0]?.id || '');
        userForm.clearErrors();
        setUserModal(true);
    };

    const openEditUser = (u) => {
        setEditingUser(u);
        userForm.clearErrors();
        userForm.setData({
            name: u.name,
            email: u.email,
            phone: u.phone || '',
            role_id: u.role_id || '',
            employee_id: u.employee_id || '',
            password: '',
            is_active: Boolean(u.is_active),
        });
        setUserModal(true);
    };

    const submitUser = (e) => {
        e.preventDefault();
        if (editingUser) {
            userForm.put(`/master/users/${editingUser.id}`, { onSuccess: () => setUserModal(false) });
        } else {
            userForm.post('/master/users', { onSuccess: () => setUserModal(false) });
        }
    };

    const openCreateRole = () => {
        setEditingRole(null);
        roleForm.setData({ name: '', description: '', permissions: buildEmptyPerms() });
        roleForm.clearErrors();
        setRoleModal(true);
    };

    const openEditRole = (r) => {
        setEditingRole(r);
        const merged = buildEmptyPerms();
        Object.keys(modules).forEach((m) => {
            if (r.permissions?.[m]) {
                merged[m] = { view: Boolean(r.permissions[m].view), manage: Boolean(r.permissions[m].manage) };
            }
        });
        roleForm.clearErrors();
        roleForm.setData({ name: r.name, description: r.description || '', permissions: merged });
        setRoleModal(true);
    };

    const togglePerm = (mod, action) => {
        const cur = roleForm.data.permissions[mod] || { view: false, manage: false };
        const nextVal = !cur[action];
        const nextMod = { ...cur, [action]: nextVal };
        if (action === 'manage' && nextVal) nextMod.view = true;
        if (action === 'view' && !nextVal) nextMod.manage = false;
        roleForm.setData('permissions', { ...roleForm.data.permissions, [mod]: nextMod });
    };

    const submitRole = (e) => {
        e.preventDefault();
        if (editingRole) {
            roleForm.put(`/master/roles/${editingRole.id}`, { onSuccess: () => setRoleModal(false) });
        } else {
            roleForm.post('/master/roles', { onSuccess: () => setRoleModal(false) });
        }
    };

    return (
        <AppLayout>
            <Head title="User & Role" />
            <PageHeader
                title="Master Data — User & Role"
                subtitle="Kelola akun pengguna sistem dan matriks hak akses (RBAC) setiap modul."
                actions={
                    canManage &&
                    (tab === 'users' ? (
                        <button type="button" onClick={openCreateUser} className={btnPrimary}><UserPlus className="h-4 w-4" /> Tambah User</button>
                    ) : (
                        <button type="button" onClick={openCreateRole} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Role</button>
                    ))
                }
            />

            <div className="mb-4 inline-flex rounded-xl bg-slate-200/70 p-1">
                <button
                    type="button"
                    onClick={() => setTab('users')}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${tab === 'users' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                    Pengguna ({users.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab('roles')}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${tab === 'roles' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                    Role & Hak Akses ({roles.length})
                </button>
            </div>

            {tab === 'users' ? (
                <div className={`${cardCls} overflow-x-auto`}>
                    <table className="w-full">
                        <thead className="bg-slate-50/80">
                            <tr>
                                <th className={thCls}>Pengguna</th>
                                <th className={thCls}>Role</th>
                                <th className={thCls}>Karyawan Terkait</th>
                                <th className={thCls}>Login Terakhir</th>
                                <th className={thCls}>Status</th>
                                {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.map((u) => (
                                <tr key={u.id} className="hover:bg-slate-50/60">
                                    <td className={tdCls}>
                                        <p className="font-semibold text-slate-900">{u.name}</p>
                                        <p className="text-xs text-slate-500">{u.email}</p>
                                    </td>
                                    <td className={tdCls}>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                                            <ShieldCheck className="h-3 w-3" /> {u.role?.name || '-'}
                                        </span>
                                    </td>
                                    <td className={tdCls}>{u.employee?.name || '-'}</td>
                                    <td className={`${tdCls} text-xs text-slate-500`}>{u.last_login_at ? formatDateTime(u.last_login_at) : 'Belum pernah'}</td>
                                    <td className={tdCls}><StatusBadge status={u.is_active ? 'active' : 'inactive'} /></td>
                                    {canManage && (
                                        <td className={`${tdCls} text-right whitespace-nowrap`}>
                                            <button type="button" onClick={() => openEditUser(u)} className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></button>
                                            {u.id !== auth?.user?.id && (
                                                <button type="button" onClick={() => setDeleting({ type: 'user', item: u })} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {roles.map((r) => {
                        const modCount = Object.values(r.permissions || {}).filter((p) => p?.view || p?.manage).length;
                        return (
                            <div key={r.id} className={`${cardCls} p-5 flex flex-col justify-between`}>
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-base font-bold text-slate-900">{r.name}</h3>
                                            <p className="text-xs font-mono text-slate-400">{r.slug}</p>
                                        </div>
                                        {r.is_system && (
                                            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white">SISTEM</span>
                                        )}
                                    </div>
                                    <p className="mt-2 text-xs text-slate-500">{r.description || 'Tidak ada deskripsi.'}</p>
                                    <div className="mt-4 flex items-center gap-3 text-xs text-slate-600">
                                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold">{r.users_count} pengguna</span>
                                        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">{modCount} modul aktif</span>
                                    </div>
                                </div>
                                {canManage && (
                                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                                        <button type="button" onClick={() => openEditRole(r)} className={btnSecondary}>
                                            <Pencil className="h-3.5 w-3.5" /> Atur Izin
                                        </button>
                                        {!r.is_system && (
                                            <button type="button" onClick={() => setDeleting({ type: 'role', item: r })} className="rounded-xl p-2 text-rose-600 hover:bg-rose-50">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* User Modal */}
            <Modal open={userModal} onClose={() => setUserModal(false)} title={editingUser ? 'Edit Pengguna' : 'Tambah Pengguna'}>
                <form onSubmit={submitUser} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Nama Lengkap" required error={userForm.errors.name}>
                            <input className={inputCls} value={userForm.data.name} onChange={(e) => userForm.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Email" required error={userForm.errors.email}>
                            <input type="email" className={inputCls} value={userForm.data.email} onChange={(e) => userForm.setData('email', e.target.value)} />
                        </FormField>
                        <FormField label="Role" required error={userForm.errors.role_id}>
                            <select className={inputCls} value={userForm.data.role_id} onChange={(e) => userForm.setData('role_id', e.target.value)}>
                                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Hubungkan ke Karyawan">
                            <select className={inputCls} value={userForm.data.employee_id} onChange={(e) => userForm.setData('employee_id', e.target.value)}>
                                <option value="">— Opsional —</option>
                                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="No. HP">
                            <input className={inputCls} value={userForm.data.phone} onChange={(e) => userForm.setData('phone', e.target.value)} />
                        </FormField>
                        <FormField label={editingUser ? 'Password Baru (Opsional)' : 'Password'} required={!editingUser} error={userForm.errors.password}>
                            <input type="password" className={inputCls} value={userForm.data.password} onChange={(e) => userForm.setData('password', e.target.value)} />
                        </FormField>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={userForm.data.is_active} onChange={(e) => userForm.setData('is_active', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                        Akun aktif
                    </label>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setUserModal(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={userForm.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>

            {/* Role Modal */}
            <Modal open={roleModal} onClose={() => setRoleModal(false)} title={editingRole ? `Edit Role — ${editingRole.name}` : 'Tambah Role Baru'} size="lg">
                <form onSubmit={submitRole} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Nama Role" required error={roleForm.errors.name}>
                            <input className={inputCls} value={roleForm.data.name} onChange={(e) => roleForm.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Deskripsi">
                            <input className={inputCls} value={roleForm.data.description} onChange={(e) => roleForm.setData('description', e.target.value)} />
                        </FormField>
                    </div>

                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className={thCls}>Modul</th>
                                    <th className={`${thCls} text-center`}>Lihat (View)</th>
                                    <th className={`${thCls} text-center`}>Kelola (Create/Edit/Delete)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {Object.entries(modules).map(([key, label]) => (
                                    <tr key={key}>
                                        <td className="px-4 py-2.5 font-medium text-slate-800">{label}</td>
                                        <td className="px-4 py-2.5 text-center">
                                            <input
                                                type="checkbox"
                                                disabled={editingRole?.slug === 'super-admin'}
                                                checked={Boolean(roleForm.data.permissions[key]?.view)}
                                                onChange={() => togglePerm(key, 'view')}
                                                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                                            />
                                        </td>
                                        <td className="px-4 py-2.5 text-center">
                                            <input
                                                type="checkbox"
                                                disabled={editingRole?.slug === 'super-admin'}
                                                checked={Boolean(roleForm.data.permissions[key]?.manage)}
                                                onChange={() => togglePerm(key, 'manage')}
                                                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setRoleModal(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={roleForm.processing} className={btnPrimary}>Simpan Role</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    const url = deleting.type === 'user' ? `/master/users/${deleting.item.id}` : `/master/roles/${deleting.item.id}`;
                    router.delete(url, { onFinish: () => setDeleting(null) });
                }}
                message={`Hapus ${deleting?.type === 'user' ? 'pengguna' : 'role'} "${deleting?.item?.name}"?`}
            />
        </AppLayout>
    );
}
