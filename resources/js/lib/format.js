export function formatRupiah(value) {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(num);
}

export function formatNumber(value, maxDecimals = 2) {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) return '0';
    return new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: maxDecimals,
    }).format(num);
}

export function formatDate(value) {
    if (!value) return '-';
    const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(d);
}

export function formatDateTime(value) {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d);
}

export function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

export function can(user, module, action = 'view') {
    if (!user?.role) return false;
    if (user.role.slug === 'super-admin') return true;
    const p = user.role.permissions?.[module];
    if (!p) return false;
    if (action === 'view') return Boolean(p.view || p.manage);
    return Boolean(p[action]);
}

export const STATUS_MAP = {
    // Sales Order
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700 ring-slate-200' },
    confirmed: { label: 'Dikonfirmasi', cls: 'bg-blue-50 text-blue-700 ring-blue-200' },
    in_production: { label: 'Proses Produksi', cls: 'bg-violet-50 text-violet-700 ring-violet-200' },
    qc_passed: { label: 'Lulus QC', cls: 'bg-teal-50 text-teal-700 ring-teal-200' },
    packing: { label: 'Packing', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    shipped: { label: 'Dikirim', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
    completed: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    cancelled: { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },

    // Payment status
    unpaid: { label: 'Belum Bayar', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },
    partial: { label: 'DP / Sebagian', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    paid: { label: 'Lunas', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    verified: { label: 'Terverifikasi', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    pending: { label: 'Menunggu', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    void: { label: 'Void', cls: 'bg-slate-100 text-slate-600 ring-slate-200' },

    // Mockup
    revision: { label: 'Revisi', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    approved: { label: 'Disetujui', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },

    // Production
    queued: { label: 'Antrian', cls: 'bg-slate-100 text-slate-700 ring-slate-200' },
    in_progress: { label: 'Dikerjakan', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
    hold: { label: 'Ditunda', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    rework_sent: { label: 'Ke Rework', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },
    scrap: { label: 'Afker / Scrap', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },

    // Priority
    normal: { label: 'Normal', cls: 'bg-slate-100 text-slate-700 ring-slate-200' },
    urgent: { label: 'Urgent', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    express: { label: 'Express', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },

    // Packing & Shipping
    ready_to_ship: { label: 'Siap Kirim', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    scheduled: { label: 'Terjadwal', cls: 'bg-blue-50 text-blue-700 ring-blue-200' },
    in_transit: { label: 'Dalam Perjalanan', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
    delivered: { label: 'Terkirim', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    returned: { label: 'Retur', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },

    // Finance
    posted: { label: 'Tercatat', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    income: { label: 'Pemasukan', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    expense: { label: 'Pengeluaran', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },

    // Stock
    in: { label: 'Masuk', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    out: { label: 'Keluar', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },
    adjustment: { label: 'Opname', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },

    // Active
    active: { label: 'Aktif', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    inactive: { label: 'Nonaktif', cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export const STAGE_LABELS = {
    printing: 'Printing',
    press: 'Press',
    cutting: 'Cutting',
    sewing: 'Sewing',
    finishing: 'Finishing',
    qc: 'QC',
    rework: 'Rework',
    completed: 'Selesai',
};

export const SERVICE_TYPE_LABELS = {
    full_order: 'Full Order',
    jasa_printing: 'Jasa Printing',
    cmt: 'CMT / Makloon',
};

export const COST_TYPE_LABELS = {
    material: 'Material',
    printing: 'Jasa Printing',
    labor: 'Tenaga Kerja',
    overhead: 'Overhead',
    shipping: 'Pengiriman',
    other: 'Lainnya',
};

export const DIVISION_OPTIONS = [
    { value: 'sales', label: 'Sales & CS' },
    { value: 'design', label: 'Desain' },
    { value: 'printing', label: 'Printing' },
    { value: 'press', label: 'Press' },
    { value: 'cutting', label: 'Cutting' },
    { value: 'sewing', label: 'Sewing / Jahit' },
    { value: 'finishing', label: 'Finishing' },
    { value: 'qc', label: 'Quality Control (QC)' },
    { value: 'gudang', label: 'Gudang' },
    { value: 'packing', label: 'Packing' },
    { value: 'pengiriman', label: 'Pengiriman / Kurir' },
    { value: 'keuangan', label: 'Keuangan' },
    { value: 'admin', label: 'Admin / Manajemen' },
];
