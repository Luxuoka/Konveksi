import { Head, useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff, Factory, Lock, Mail, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { inputCls } from '../../Components/UI';

export default function Login() {
    const { appSettings, flash } = usePage().props;
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
            <Head title="Masuk" />

            {/* Left Brand Panel */}
            <div className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white relative overflow-hidden">
                <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
                <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />

                <div className="relative z-10 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
                        <Factory className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <p className="text-lg font-bold tracking-tight">{appSettings?.company_name || 'KonveksiPro Apparel'}</p>
                        <p className="text-xs text-indigo-300/80 uppercase tracking-widest font-medium">
                            Sistem Manajemen Konveksi
                        </p>
                    </div>
                </div>

                <div className="relative z-10 max-w-md space-y-6">
                    <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
                        Kelola pesanan, produksi, gudang & keuangan dalam satu sistem.
                    </h1>
                    <p className="text-sm text-slate-300 leading-relaxed">
                        Pantau alur kerja konveksi dari order sales, printing, press, cutting, sewing, finishing, QC,
                        rework, hingga packing, surat jalan, dan laporan laba rugi secara real-time.
                    </p>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                        {[
                            { title: 'Produksi', desc: '7 Tahap WIP & QC' },
                            { title: 'Gudang', desc: 'Stok & Mutasi Otomatis' },
                            { title: 'Keuangan', desc: 'HPP, AR & Laba Rugi' },
                        ].map((item) => (
                            <div key={item.title} className="rounded-xl border border-white/10 bg-white/5 p-3">
                                <p className="text-sm font-semibold text-white">{item.title}</p>
                                <p className="mt-0.5 text-[11px] text-slate-400">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <p className="relative z-10 text-xs text-slate-500">
                    © {new Date().getFullYear()} {appSettings?.company_name || 'KonveksiPro Apparel'}
                </p>
            </div>

            {/* Right Login Form */}
            <div className="flex items-center justify-center p-6 sm:p-12">
                <div className="w-full max-w-md">
                    <div className="mb-8 flex items-center gap-3 lg:hidden">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                            <Factory className="h-5 w-5" />
                        </div>
                        <span className="text-lg font-bold text-slate-900">
                            {appSettings?.company_name || 'KonveksiPro Apparel'}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Masuk ke Akun Anda</h2>
                        <p className="mt-1 text-sm text-slate-500">Silakan masukkan email dan password yang terdaftar.</p>

                        {flash?.success && (
                            <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-700">
                                {flash.success}
                            </div>
                        )}
                        {flash?.error && (
                            <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                                {flash.error}
                            </div>
                        )}

                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="email"
                                        autoFocus
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="admin@konveksi.local"
                                        className={`${inputCls} pl-10 py-2.5`}
                                    />
                                </div>
                                {errors.email && <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="••••••••"
                                        className={`${inputCls} pl-10 pr-10 py-2.5`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {errors.password && <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>}
                            </div>

                            <label className="flex items-center gap-2 text-xs text-slate-600 select-none">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                Ingat saya di perangkat ini
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 transition"
                            >
                                {processing ? 'Memverifikasi...' : 'Masuk'}
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
