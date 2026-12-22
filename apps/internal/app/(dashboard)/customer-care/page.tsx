'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@mikala/lib';
import { Headphones, Search, Eye, X, Plus, CheckCircle, Clock, AlertCircle, Users, HeartPulse, MessageSquare, BarChart2, UserPlus, Check, Briefcase, TrendingUp, XCircle, Repeat, Download, FileText, KeyRound } from 'lucide-react';
import ResetPasswordAkunModal from '@/components/ResetPasswordAkunModal';
import { usePagination } from '@/lib/usePagination';
import Pagination from '@/components/Pagination';

const statusMap: any = {
  pending:     { label:'Pending',      color:'#f59e0b', bg:'rgba(245,158,11,0.15)',  border:'rgba(245,158,11,0.3)',  icon: Clock },
  confirmed:   { label:'Dikonfirmasi', color:'#3b82f6', bg:'rgba(59,130,246,0.15)',  border:'rgba(59,130,246,0.3)',  icon: CheckCircle },
  in_progress: { label:'Berjalan',     color:'#10b981', bg:'rgba(16,185,129,0.15)',  border:'rgba(16,185,129,0.3)',  icon: CheckCircle },
  completed:   { label:'Selesai',      color:'#6b7280', bg:'rgba(107,114,128,0.15)', border:'rgba(107,114,128,0.3)', icon: CheckCircle },
  cancelled:   { label:'Dibatalkan',   color:'#ef4444', bg:'rgba(239,68,68,0.15)',   border:'rgba(239,68,68,0.3)',   icon: AlertCircle },
  on_hold:     { label:'Ditahan',      color:'#8b5cf6', bg:'rgba(139,92,246,0.15)',  border:'rgba(139,92,246,0.3)',  icon: Clock },
};

// Tabs utama sesuai file mockup: Layanan / Leads / Deal / Exchange (Klien/Pasien/Feedback/Report
// dihapus dari sini -- Report sekarang cukup lewat tombol "Laporan" ke /customer-care/laporan)
const TABS = [
  { key:'layanan',  label:'Layanan',  icon: HeartPulse },
  { key:'leads',    label:'Leads',    icon: Briefcase },
  { key:'deal',     label:'Deal',     icon: TrendingUp },
  { key:'exchange', label:'Exchange', icon: Repeat },
];

const leadStatusMap: any = {
  0: { label:'Proses',  color:'#f59e0b', bg:'rgba(245,158,11,0.15)', border:'rgba(245,158,11,0.3)', icon: Clock },
  1: { label:'Deal',    color:'#10b981', bg:'rgba(16,185,129,0.15)', border:'rgba(16,185,129,0.3)', icon: CheckCircle },
  2: { label:'Batal',   color:'#ef4444', bg:'rgba(239,68,68,0.15)',  border:'rgba(239,68,68,0.3)',  icon: XCircle },
  3: { label:'Gantung', color:'#6b7280', bg:'rgba(107,114,128,0.15)', border:'rgba(107,114,128,0.3)', icon: Clock },
  4: { label:'Stop',    color:'#64748b', bg:'rgba(100,116,139,0.15)', border:'rgba(100,116,139,0.3)', icon: XCircle },
};

const REFERENSI_TIPE_OPTIONS = ['Keluarga', 'Teman', 'Mitra', 'Website', 'Sosmed', 'Iklan', 'Institusi B2B'];
const TIPE_PEKERJAAN_OPTIONS = ['Perawat Homecare','Perawat Lansia / Caregiver','Babysitter','Babysitter New Born Care','Perawat Jiwa','Caregiver / Kaigo (Jepang)','Ke Jepang Lainnya'];
const AGAMA_KLIEN = ['Islam','Katholik','Kristen','Hindu','Budha','Konghucu','Lainnya'];
const REFERENSI_SUB_OPTIONS: Record<string, string[]> = {
  Website: ['Web MGM', 'Web MGA', 'Web Lainnya'],
  Sosmed: ['Instagram', 'Facebook', 'TikTok', 'YouTube', 'X', 'Lainnya'],
  Iklan: ['Instagram', 'Facebook', 'TikTok', 'YouTube', 'X', 'Lainnya'],
  'Institusi B2B': ['Fuji Academy', 'Tentrem Jiwa', 'Lainnya'],
};

// Status tampilan: Deal yang sudah pernah Exchange ditampilkan sebagai "Exchange" (sesuai dokumen)
// Tier dari gaji mitra per bulan: [level, batas bawah, keterangan]. Samakan dgn GAJI_TIER di API (IsiTierDariGaji.php)
const GAJI_TIER: Record<string, [string, number, string][]> = {
  'Perawat Medis': [['Senior', 6000000, 'Gaji 6 jt ke atas'], ['Medium', 5000000, 'Gaji 5 - 6 jt'], ['Junior', 4000000, 'Gaji 4 - 5 jt']],
  'Perawat Jiwa': [['Senior', 6000000, 'Gaji 6 jt ke atas'], ['Medium', 5000000, 'Gaji 5 - 6 jt'], ['Junior', 4000000, 'Gaji 4 - 5 jt']],
  'Caregiver': [['Senior', 4000000, 'Gaji 4 jt ke atas'], ['Medium', 3500000, 'Gaji 3,5 - 4 jt'], ['Junior', 3000000, 'Gaji 3 - 3,5 jt']],
};
const ketGajiTier = (layanan: string, tier: string) =>
  (tier || '').endsWith('Bulanan') ? GAJI_TIER[layanan]?.find(([level]) => tier.startsWith(level))?.[2] : undefined;

function getLeadStatusDisplay(item: any) {
  if (item.status === 1 && (item.exchanges_count > 0)) {
    return { label:'Exchange', color:'#8b5cf6', bg:'rgba(139,92,246,0.15)', border:'rgba(139,92,246,0.3)', icon: Repeat };
  }
  return leadStatusMap[item.status] ?? leadStatusMap[0];
}

const CC_SUBTABS = [
  { key:'layanan',  label:'Layanan' },
  { key:'leads',    label:'Leads' },
  { key:'deal',     label:'Deal' },
  { key:'exchange', label:'Exchange' },
];

// Filter baris tabel berdasarkan search per kolom (mirip Excel autofilter). `getters`
// memetakan key kolom ke fungsi pengambil teks yang dicari; kolom tanpa getter (mis. kolom
// Aksi/No urut) tidak ikut difilter.
function applyColFilters<T>(items: T[], colFilters: Record<string, string>, getters: Record<string, (item: T) => string>): T[] {
  const active = Object.entries(colFilters).filter(([, v]) => v && v.trim() !== '');
  if (active.length === 0) return items;
  return items.filter(item => active.every(([k, v]) => (getters[k]?.(item) || '').toLowerCase().includes(v.trim().toLowerCase())));
}

// Header kolom tabel dengan input search kecil di bawah label (mirip filter Excel).
function ThSearch({ label, value, onChange }: { label: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <th style={{ padding:'10px 16px 8px', textAlign:'left', verticalAlign:'top' }}>
      <div style={{ fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase', marginBottom: onChange ? '5px' : 0 }}>{label}</div>
      {onChange && (
        <input value={value||''} onChange={e => onChange(e.target.value)} placeholder="Cari..."
          style={{ width:'100%', minWidth:'80px', padding:'4px 6px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'6px', color:'var(--text)', fontSize:'11px', fontWeight:400, textTransform:'none' }} />
      )}
    </th>
  );
}

function parseJsonArraySafe(v: any): string[] {
  if (!v) return [];
  try {
    const parsed = typeof v === 'string' ? JSON.parse(v) : v;
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch { return []; }
}

function buildLeadDetailRows(item: any) {
  const alatMedis = parseJsonArraySafe(item.alat_medis);
  const alasanStatus = parseJsonArraySafe(item.alasan_status);
  const referensiLabel = [item.referensi_tipe, item.referensi_sub].filter(Boolean).join(' · ')
    || item.referensi_klien?.nama_lengkap || item.referensi_mitra?.user?.name || item.nama_referensi || '-';
  return [
    { label:'No. Order', value: item.nomor || '-' },
    ...(item.nik ? [{ label:'NIK', value: item.nik }] : []),
    { label:'Jenis Layanan', value: (item.layanan?.nama || '-') + (item.tier_nama ? ' · '+item.tier_nama : '') },
    { label:'Klien Terdaftar (akun)', value: item.klien?.nama_lengkap || item.klien?.user?.name || '-' },
    { label:'Nama Cust/PJ', value: item.nama_leads || '-' },
    { label:'No WA Cust/PJ', value: item.kontak || '-' },
    { label:'No. Rumah', value: item.no_rumah || '-' },
    { label:'No. KTP Cust/PJ', value: item.no_ktp_cust_pj || '-' },
    { label:'Hubungan dengan Pasien', value: item.hubungan_dengan_pasien || '-' },
    { label:'Email Cust/PJ', value: item.email_cust_pj || '-' },
    { label:'Alamat Cust/PJ', value: item.alamat_cust_pj || '-' },
    { label:'Nama Klien', value: item.nama_pasien || '-' },
    { label:'Tgl Lahir Klien', value: item.tanggal_lahir_klien ? new Date(item.tanggal_lahir_klien).toLocaleDateString('id-ID') : '-' },
    { label:'Jenis Kelamin', value: item.jenis_kelamin_klien === 'L' ? 'Laki-laki' : item.jenis_kelamin_klien === 'P' ? 'Perempuan' : '-' },
    { label:'TB / BB', value: (item.tinggi_badan || '-') + ' cm / ' + (item.berat_badan || '-') + ' kg' },
    { label:'Alamat Klien', value: item.alamat_klien || '-' },
    { label:'Diagnosis Awal', value: item.diagnosis_awal || '-' },
    { label:'Deskripsi Diagnosa', value: item.deskripsi_diagnosa || '-' },
    { label:'Alat Pendukung', value: item.alat_pendukung || '-' },
    { label:'Alat Medis', value: alatMedis.length ? alatMedis.join(', ') : '-' },
    { label:'Sumber', value: item.sumber || '-' },
    { label:'Referensi', value: referensiLabel },
    { label:'Catatan', value: item.catatan || '-' },
    { label:'Mitra', value: item.mitra?.user?.name || '-' },
    ...(item.status === 1 ? [
      { label:'Tanggal Mulai Kerja', value: item.deal_at ? new Date(item.deal_at).toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' }) : '-' },
      { label:'Kesadaran', value: item.kesadaran || '-' },
      { label:'Komunikasi', value: item.komunikasi || '-' },
      { label:'Kelemahan', value: item.kelemahan || '-' },
      { label:'Mobilisasi', value: item.mobilisasi || '-' },
      { label:'Jasa Disetujui', value: item.jasa_disetujui || '-' },
      { label:'Honor Mitra', value: item.honor_mitra || '-' },
      { label:'Manajemen Fee', value: item.management_fee || '-' },
      { label:'Biaya Admin', value: item.biaya_admin || '-' },
    ] : []),
    ...(item.status === 2 ? [
      { label:'Tanggal Batal', value: item.batal_at ? new Date(item.batal_at).toLocaleString('id-ID') : '-' },
      { label:'Alasan Batal', value: item.alasan_batal || '-' },
    ] : []),
    ...(item.status === 3 ? [
      { label:'Alasan Gantung', value: alasanStatus.length ? alasanStatus.join('; ') : '-' },
    ] : []),
    { label:'Dibuat oleh', value: (item.creator?.name || '-') + (item.created_at ? ' · '+new Date(item.created_at).toLocaleString('id-ID') : '') },
  ];
}

function buildExchangeDetailRows(item: any) {
  return [
    { label:'Leads Terkait', value: (item.lead?.nama_leads || '-') + (item.lead?.nomor ? ' ('+item.lead.nomor+')' : '') },
    { label:'Jenis Layanan', value: (item.lead?.layanan?.nama || '-') + (item.lead?.tier_nama ? ' · '+item.lead.tier_nama : '') },
    { label:'Mitra Lama', value: item.mitra_lama?.user?.name || '-' },
    { label:'Mitra Baru', value: item.mitra_baru?.user?.name || '-' },
    { label:'Alasan Exchange', value: item.alasan || '-' },
    { label:'Tanggal Exchange', value: item.exchanged_at ? new Date(item.exchanged_at).toLocaleString('id-ID') : '-' },
    { label:'Dicatat oleh', value: (item.creator?.name || '-') + (item.created_at ? ' · '+new Date(item.created_at).toLocaleString('id-ID') : '') },
  ];
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapePdfText(s: string): string {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapPdfLine(line: string, maxLen: number): string[] {
  if (line.length <= maxLen) return [line];
  const words = line.split(' ');
  const out: string[] = [];
  let cur = '';
  words.forEach(w => {
    if ((cur + ' ' + w).trim().length > maxLen) { if (cur) out.push(cur); cur = w; }
    else { cur = (cur + ' ' + w).trim(); }
  });
  if (cur) out.push(cur);
  return out;
}

function buildSimplePdfBlob(title: string, subtitle: string, rows: { label: string; value: string }[]): Blob {
  const rawLines: string[] = [title, subtitle, ''];
  rows.forEach(r => rawLines.push((r.label + ': ' + (r.value || '-'))));
  rawLines.push('');
  rawLines.push('Dicetak: ' + new Date().toLocaleString('id-ID'));

  const wrapped: string[] = [];
  rawLines.forEach(l => wrapped.push(...wrapPdfLine(l, 90)));

  const startY = 800;
  const lineHeight = 16;
  let ops = 'BT\n/F1 11 Tf\n50 ' + startY + ' Td\n';
  wrapped.forEach((line, i) => {
    const text = escapePdfText(line);
    if (i === 0) ops += '(' + text + ') Tj\n';
    else ops += '0 -' + lineHeight + ' Td\n(' + text + ') Tj\n';
  });
  ops += 'ET';

  const objects: string[] = [];
  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[2] = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  objects[3] = '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 595 842] /Contents 5 0 R >>\nendobj\n';
  objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  objects[5] = '5 0 obj\n<< /Length ' + ops.length + ' >>\nstream\n' + ops + '\nendstream\nendobj\n';

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 1; i <= 5; i++) { offsets.push(pdf.length); pdf += objects[i]; }
  const xrefStart = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF';

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}

function calcUsiaFromDob(dob?: string | null): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const today = new Date();
  let usia = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) usia--;
  return usia;
}

function exportRowsToXls(filename: string, headers: string[], rows: (string|number)[][]) {
  const esc = (s: any) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let html = '<table><thead><tr>' + headers.map(h => '<th>'+esc(h)+'</th>').join('') + '</tr></thead><tbody>';
  rows.forEach(r => { html += '<tr>' + r.map(c => '<td>'+esc(c)+'</td>').join('') + '</tr>'; });
  html += '</tbody></table>';
  downloadBlob(new Blob(['﻿', html], { type: 'application/vnd.ms-excel' }), filename);
}

export default function CustomerCarePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('layanan');
  const [showResetPw, setShowResetPw] = useState(false);
  const [layanan, setLayanan] = useState<any[]>([]);
  const [klien, setKlien] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState<any>(null);

  // Form klien
  const [showFormKlien, setShowFormKlien] = useState(false);
  const [formKlien, setFormKlien] = useState({ nama:'', email:'', phone:'', alamat:'', kota:'', provinsi:'', tipe:'individu', password:'password123' });
  const [savingKlien, setSavingKlien] = useState(false);
  const [kredensial, setKredensial] = useState<any>(null);

  // Assign mitra state
  const [showAssign, setShowAssign] = useState(false);
  const [assignOrderId, setAssignOrderId] = useState<number|null>(null);
  const [assignMitraId, setAssignMitraId] = useState('');
  const [savingAssign, setSavingAssign] = useState(false);

  // Orders state (dipakai juga oleh tombol Assign di tab Layanan)
  const [orders, setOrders] = useState<any[]>([]);
  const [showFormOrder, setShowFormOrder] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [mitraList, setMitraList] = useState<any[]>([]);
  const [allMitraList, setAllMitraList] = useState<any[]>([]); // semua mitra (tanpa filter status) - dipakai utk field Referensi Mitra
  const [formOrder, setFormOrder] = useState({
    klien_id:'', pasien_id:'', mitra_id:'', layanan_type:'homecare_harian',
    tanggal_mulai:'', tanggal_selesai:'', lokasi:'', harga_per_shift:'0', total_shift:'1', deskripsi:''
  });

  // Leads pipeline dashboard state
  const [ccSubTab, setCcSubTab] = useState('layanan');
  const [leadsSummary, setLeadsSummary] = useState<any>(null);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [cmsLayananList, setCmsLayananList] = useState<any[]>([]);
  const [leadsList, setLeadsList] = useState<any[]>([]);
  const [loadingLeadsList, setLoadingLeadsList] = useState(false);
  const [leadsStatusFilter, setLeadsStatusFilter] = useState('');
  const [layananDrillFilter, setLayananDrillFilter] = useState<{ layanan_id: any; tier_nama: string|null; label: string; mode?: string; tier_dikenal?: string[] }|null>(null);
  // Cocokkan lead dgn baris tabel Layanan yg diklik "Detail". mode: 'tier' (layanan+tier persis),
  // 'tanpa_tier' (layanan sama, tier kosong/tidak dikenal), 'tanpa_layanan' (layanan kosong, mis. Deal migrasi).
  const cocokDrill = (item: any) => {
    const f = layananDrillFilter;
    if (!f) return true;
    if (f.mode === 'tanpa_layanan') return !item.cms_layanan_id || !(leadsSummary?.by_layanan || []).some((r: any) => r.layanan_id && String(r.layanan_id) === String(item.cms_layanan_id));
    if (String(item.cms_layanan_id) !== String(f.layanan_id)) return false;
    if (f.mode === 'tanpa_tier') return !item.tier_nama || !(f.tier_dikenal || []).includes(item.tier_nama);
    return (item.tier_nama || null) === (f.tier_nama || null);
  };

  // Search per kolom (mirip filter Excel) di tabel Leads/Deal/Exchange
  const [leadsColFilters, setLeadsColFilters] = useState<Record<string,string>>({});
  const [dealColFilters, setDealColFilters] = useState<Record<string,string>>({});
  const [exchangeColFilters, setExchangeColFilters] = useState<Record<string,string>>({});

  // Getter per kolom -- dipakai bareng oleh tabel (search per kolom) & export .xls, supaya
  // hasil download selalu sesuai filter yang lagi aktif di tabel.
  const leadsGetters = {
    nomor: (i: any) => i.nomor || '',
    tanggal: (i: any) => i.created_at ? new Date(i.created_at).toLocaleDateString('id-ID') : '',
    nama_klien: (i: any) => i.nama_pasien || '',
    alamat_klien: (i: any) => i.alamat_klien || '',
    nama_cust: (i: any) => i.nama_leads || '',
    alamat_cust: (i: any) => i.alamat_cust_pj || '',
    kontak: (i: any) => i.kontak || '',
    status: (i: any) => getLeadStatusDisplay(i).label || '',
  };
  const dealGetters = {
    nik: (i: any) => i.nik || i.nomor || '',
    nama_klien: (i: any) => i.nama_pasien || '',
    alamat_klien: (i: any) => i.alamat_klien || '',
    nama_cust: (i: any) => i.nama_leads || '',
    alamat_cust: (i: any) => i.alamat_cust_pj || '',
    kontak: (i: any) => i.kontak || '',
    diagnosa: (i: any) => i.diagnosis_awal || '',
    status: (i: any) => i.status === 4 ? 'Stop' : (getLeadStatusDisplay(i).label || ''),
  };
  const exchangeGetters = {
    nomor: (i: any) => i.nomor || '',
    leads: (i: any) => ((i.lead?.nama_leads||'') + ' ' + (i.lead?.nomor||'')),
    mitra_lama: (i: any) => i.mitra_lama?.user?.name || '',
    mitra_baru: (i: any) => i.mitra_baru?.user?.name || '',
    alasan: (i: any) => i.alasan || '',
    tanggal: (i: any) => i.exchanged_at ? new Date(i.exchanged_at).toLocaleDateString('id-ID') : '',
  };

  // Form tambah Leads
  const [showFormLead, setShowFormLead] = useState(false);
  const DEFAULT_FORM_LEAD = {
    cms_layanan_id:'', tier_nama:'', klien_id:'',
    // Cust/PJ
    nama_leads:'', kontak:'', no_rumah:'', alamat_cust_pj:'', no_ktp_cust_pj:'', hubungan_dengan_pasien:'', email_cust_pj:'',
    // Klien / Pasien
    nama_pasien:'', alamat_klien:'', alamat_klien_2:'', tanggal_lahir_klien:'', no_wa_klien:'', tinggi_badan:'', berat_badan:'', jenis_kelamin_klien:'',
    agama_klien:'',
    diagnosis_awal:'', deskripsi_diagnosa:'', alat_pendukung:'', alat_medis:['','','','',''],
    // Referensi
    referensi_tipe:'', referensi_sub:'', referensi_klien_id:'', referensi_mitra_id:'', nama_referensi:'', kontak_referensi:'',
    catatan:'',
  };
  const [formLead, setFormLead] = useState<any>(DEFAULT_FORM_LEAD);
  const [savingLead, setSavingLead] = useState(false);
  const [klienSearch, setKlienSearch] = useState('');
  const [showKlienResults, setShowKlienResults] = useState(false);
  const [referensiSearch, setReferensiSearch] = useState('');
  const [showReferensiResults, setShowReferensiResults] = useState(false);
  const [mitraReferensiSearch, setMitraReferensiSearch] = useState('');
  const [showMitraReferensiResults, setShowMitraReferensiResults] = useState(false);

  // Edit Detail Leads (saat status Proses/Gantung) - berisi field detail lengkap yang
  // sebelumnya ada di form Tambah Leads (layanan/tier, cari klien, KTP, email, no wa klien, dst).
  const [editLeadForm, setEditLeadForm] = useState<any>(null);
  const [savingEditLead, setSavingEditLead] = useState(false);
  const [editKlienSearch, setEditKlienSearch] = useState('');
  const [showEditKlienResults, setShowEditKlienResults] = useState(false);
  const [editReferensiSearch, setEditReferensiSearch] = useState('');
  const [showEditReferensiResults, setShowEditReferensiResults] = useState(false);
  const [editMitraReferensiSearch, setEditMitraReferensiSearch] = useState('');
  const [showEditMitraReferensiResults, setShowEditMitraReferensiResults] = useState(false);

  // Modal Deal
  const [dealTarget, setDealTarget] = useState<any>(null);
  const [dealMitraId, setDealMitraId] = useState('');
  const [dealMitraTipeFilter, setDealMitraTipeFilter] = useState('');
  const [dealMitraSearch, setDealMitraSearch] = useState('');
  const [dealForm, setDealForm] = useState({
    mitra_nim:'', biaya_admin:'', honor_mitra:'', management_fee:'', rekom_fee:'', uang_cuti_mitra:'500000',
    kesadaran:'', komunikasi:'', kelemahan:'', mobilisasi:'',
    jasa_diminta:'', jasa_disarankan:'', jasa_disetujui:'', cms_layanan_id:'', tier_nama:'', pembantu:'', cara_mencuci_baju:'', tanggal_mulai:'',
  });
  const [savingDeal, setSavingDeal] = useState(false);

  // Modal Batal (Loss)
  const [batalTarget, setBatalTarget] = useState<any>(null);
  const [alasanBatal, setAlasanBatal] = useState('');
  const [savingBatal, setSavingBatal] = useState(false);

  // Modal Gantung (on-hold)
  const [gantungTarget, setGantungTarget] = useState<any>(null);
  const [alasanGantung, setAlasanGantung] = useState('');
  const [savingGantung, setSavingGantung] = useState(false);

  // Deal & Exchange tab
  const [dealLeadsList, setDealLeadsList] = useState<any[]>([]);
  const [loadingDealList, setLoadingDealList] = useState(false);
  const [exchangeList, setExchangeList] = useState<any[]>([]);
  const [loadingExchangeList, setLoadingExchangeList] = useState(false);

  // Modal Log Exchange
  const [exchangeTarget, setExchangeTarget] = useState<any>(null);
  const [exchangeMitraId, setExchangeMitraId] = useState('');
  const [exchangeAlasan, setExchangeAlasan] = useState('');
  const [exchangeHonorBaru, setExchangeHonorBaru] = useState('');
  const [exchangeUangCutiBaru, setExchangeUangCutiBaru] = useState('');
  const [exchangeBiayaTransport, setExchangeBiayaTransport] = useState('');
  const [exchangeTanggal, setExchangeTanggal] = useState(''); // kosong = hari ini
  const hariIni = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD waktu lokal
  const [savingExchange, setSavingExchange] = useState(false);
  const [downloadingAdendumId, setDownloadingAdendumId] = useState<number|null>(null);
  const [tagihingTransportId, setTagihingTransportId] = useState<number|null>(null);
  const [creatingNewOrderId, setCreatingNewOrderId] = useState<number|null>(null);

  // STOP / Lanjutkan (leads yg sudah Deal, selesai/lanjut pakai jasa)
  const [stoppingId, setStoppingId] = useState<number|null>(null);
  const [lanjutkanId, setLanjutkanId] = useState<number|null>(null);

  // Kontrak MGM-Klien (1.1/1.2) di popup Detail Leads (Deal step)
  const [kontrakBiayaTransport, setKontrakBiayaTransport] = useState('');
  const [kontrakCatatan, setKontrakCatatan] = useState('');
  const [savingKontrak, setSavingKontrak] = useState(false);
  const [downloadingKontrak2, setDownloadingKontrak2] = useState(false);
  const [downloadingKontrak3, setDownloadingKontrak3] = useState(false);
  const [tagihingAdmin, setTagihingAdmin] = useState(false);
  const [refundingId, setRefundingId] = useState<number|null>(null);
  const [refundForm, setRefundForm] = useState({ refund_amount:'', refund_catatan:'' });

  // Koreksi Jenis Layanan/Tier utk leads yg sudah Deal (supaya kehitung di tabel ringkasan
  // tab Layanan) -- dipakai saat cms_layanan_id/tier_nama leads kosong/keliru.
  const [koreksiLayananId, setKoreksiLayananId] = useState('');
  const [koreksiTierNama, setKoreksiTierNama] = useState('');
  const [savingKoreksiLayanan, setSavingKoreksiLayanan] = useState(false);
  const [koreksiTglMulai, setKoreksiTglMulai] = useState('');

  // Modal Detail Leads/Deal/Exchange
  const [leadDetail, setLeadDetail] = useState<{ type: 'lead'|'exchange'; item: any }|null>(null);

  // Form pasien
  const [showFormPasien, setShowFormPasien] = useState(false);
  const [formPasien, setFormPasien] = useState({ klien_id:'', nama_lengkap:'', tanggal_lahir:'', jenis_kelamin:'L', golongan_darah:'', alamat:'', riwayat_penyakit:'', alergi:'', kontak_darurat_nama:'', kontak_darurat_phone:'', kontak_darurat_relasi:'keluarga' });
  const [savingPasien, setSavingPasien] = useState(false);
  const [pasienList, setPasienList] = useState<any[]>([]);

  // Feedback
  const [feedbackList, setFeedbackList] = useState<any[]>([]);
  const [showFormFeedback, setShowFormFeedback] = useState(false);
  const [formFeedback, setFormFeedback] = useState({ klien_id:'', rating:'5', catatan:'', tipe:'layanan' });
  const [savingFeedback, setSavingFeedback] = useState(false);

  // Report
  const [report, setReport] = useState<any>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // Pasien expand
  const [expandedKlien, setExpandedKlien] = useState<number|null>(null);
  const [pasienDetail, setPasienDetail] = useState<Record<number,any[]>>({});
  const [loadingPasien, setLoadingPasien] = useState<number|null>(null);

  useEffect(() => { fetchAll(); fetchLeadsSummary(); }, []);
  useEffect(() => {
    if (activeTab === 'leads' || activeTab === 'deal') fetchCmsLayananCatalog();
    if (activeTab === 'deal') fetchDealLeads();
    // exchange & leads keduanya butuh exchangeList (tabel Exchange sendiri + Exchange Historis di popup Detail Leads/Deal)
    if (activeTab === 'leads' || activeTab === 'deal' || activeTab === 'exchange') fetchExchangeList();
    if (activeTab === 'leads' || activeTab === 'deal') fetchLeadsList();
    if (mitraList.length === 0) fetchOrders();
  }, [activeTab]);

  useEffect(() => {
    if (dealTarget) {
      setDealForm(f => ({
        ...f,
        cms_layanan_id: dealTarget.cms_layanan_id ? String(dealTarget.cms_layanan_id) : (f.cms_layanan_id || ''),
        tier_nama: dealTarget.tier_nama || f.tier_nama || '',
        tanggal_mulai: new Date(dealTarget.deal_at || Date.now()).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }),
      }));
    }
  }, [dealTarget]);

  useEffect(() => {
    if (leadDetail?.type === 'lead' && leadDetail.item?.status === 1) {
      setKontrakBiayaTransport(leadDetail.item.biaya_transport ? String(leadDetail.item.biaya_transport) : '');
      setKontrakCatatan(leadDetail.item.catatan_revisi_kontrak || '');
      setKoreksiLayananId(leadDetail.item.cms_layanan_id ? String(leadDetail.item.cms_layanan_id) : '');
      setKoreksiTglMulai(leadDetail.item.deal_at ? new Date(leadDetail.item.deal_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) : '');
      setKoreksiTierNama(leadDetail.item.tier_nama || '');
    }
    if (leadDetail?.type === 'lead' && (leadDetail.item?.status === 0 || leadDetail.item?.status === 3)) {
      const item = leadDetail.item;
      let almed: string[] = ['','','','',''];
      try {
        const parsed = typeof item.alat_medis === 'string' ? JSON.parse(item.alat_medis) : item.alat_medis;
        if (Array.isArray(parsed)) { parsed.forEach((v: string, i: number) => { if (i < 5) almed[i] = v; }); }
      } catch {}
      setEditLeadForm({
        cms_layanan_id: item.cms_layanan_id || '', tier_nama: item.tier_nama || '', klien_id: item.klien_id || '',
        nama_leads: item.nama_leads || '', kontak: item.kontak || '', no_rumah: item.no_rumah || '',
        alamat_cust_pj: item.alamat_cust_pj || '', no_ktp_cust_pj: item.no_ktp_cust_pj || '',
        hubungan_dengan_pasien: item.hubungan_dengan_pasien || '', email_cust_pj: item.email_cust_pj || '',
        nama_pasien: item.nama_pasien || '', alamat_klien: item.alamat_klien || '', alamat_klien_2: item.alamat_klien_2 || '',
        tanggal_lahir_klien: item.tanggal_lahir_klien ? String(item.tanggal_lahir_klien).slice(0,10) : '',
        no_wa_klien: item.no_wa_klien || '', tinggi_badan: item.tinggi_badan || '', berat_badan: item.berat_badan || '',
        jenis_kelamin_klien: item.jenis_kelamin_klien || '', agama_klien: item.agama_klien || '', diagnosis_awal: item.diagnosis_awal || '',
        deskripsi_diagnosa: item.deskripsi_diagnosa || '', alat_pendukung: item.alat_pendukung || '', alat_medis: almed,
        referensi_tipe: item.referensi_tipe || '', referensi_sub: item.referensi_sub || '',
        referensi_klien_id: item.referensi_klien_id || '', referensi_mitra_id: item.referensi_mitra_id || '',
        nama_referensi: item.nama_referensi || '', kontak_referensi: item.kontak_referensi || '', catatan: item.catatan || '',
      });
    } else if (!leadDetail) {
      setEditLeadForm(null);
    }
  }, [leadDetail]);

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      apiClient.get('/internal/cc/layanan').then((r: any) => setLayanan(Array.isArray(r.data?.data) ? r.data.data : [])),
      apiClient.get('/internal/cc/klien').then((r: any) => {
        const d = r.data?.data;
        setKlien(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []);
      }),
    ]).finally(() => setLoading(false));
  };

  const fetchOrders = () => {
    apiClient.get('/internal/cc/layanan').then((r: any) => {
      const d = r.data?.data;
      setOrders(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []);
    }).catch(() => {});
    apiClient.get('/internal/mitra-list?status=available').then((r: any) => {
      setMitraList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => {});
    apiClient.get('/internal/mitra-list').then((r: any) => {
      setAllMitraList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => {});
  };

  const fetchLeadsSummary = () => {
    setLoadingLeads(true);
    apiClient.get('/internal/cc/leads/summary').then((r: any) => {
      setLeadsSummary(r.data?.data || null);
    }).catch(() => setLeadsSummary(null)).finally(() => setLoadingLeads(false));
    if (mitraList.length === 0) fetchOrders();
  };

  const fetchCmsLayananCatalog = () => {
    apiClient.get('/cms/layanan').then((r: any) => {
      setCmsLayananList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => {});
  };

  const fetchLeadsList = () => {
    setLoadingLeadsList(true);
    apiClient.get('/internal/cc/leads').then((r: any) => {
      setLeadsList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => setLeadsList([])).finally(() => setLoadingLeadsList(false));
  };

  const getTiersFor = (cmsLayananId: string | number) => {
    const l = cmsLayananList.find((x: any) => String(x.id) === String(cmsLayananId));
    if (!l || !l.tier_data) return [];
    try {
      const parsed = typeof l.tier_data === 'string' ? JSON.parse(l.tier_data) : l.tier_data;
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  };

  // Tier bulanan otomatis dari Honor Mitra; tier Harian (honor per hari) & gaji di luar rentang tidak diubah
  const isiTierDariGaji = (f: any) => {
    if ((f.tier_nama || '').endsWith('Harian')) return f;
    const l = cmsLayananList.find((x: any) => String(x.id) === String(f.cms_layanan_id));
    const level = GAJI_TIER[l?.nama]?.find(([, min]) => Number(f.honor_mitra) >= min)?.[0];
    const t = level && getTiersFor(f.cms_layanan_id).find((x: any) => x.frekuensi === 'Bulanan' && x.nama.startsWith(level));
    if (!t) return f;
    const tier = `${t.nama} - ${t.frekuensi}`;
    return { ...f, tier_nama: tier, jasa_disetujui: `${l.nama} - ${tier}` };
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLead(true);
    try {
      const payload = { ...formLead, alat_medis: (formLead.alat_medis || []).filter((x: string) => x && x.trim()) };
      await apiClient.post('/internal/cc/leads', payload);
      setShowFormLead(false);
      setFormLead(DEFAULT_FORM_LEAD);
      setKlienSearch('');
      setShowKlienResults(false);
      setReferensiSearch('');
      setShowReferensiResults(false);
      fetchLeadsList();
      fetchLeadsSummary();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menambahkan leads'); }
    finally { setSavingLead(false); }
  };

  const handleMarkDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealTarget) return;
    setSavingDeal(true);
    try {
      await apiClient.patch('/internal/cc/leads/'+dealTarget.id+'/deal', { mitra_id: dealMitraId || undefined, ...dealForm });
      setDealTarget(null);
      setDealMitraId('');
      setDealMitraSearch('');
      setDealForm({ mitra_nim:'', biaya_admin:'', honor_mitra:'', management_fee:'', rekom_fee:'', uang_cuti_mitra:'500000', kesadaran:'', komunikasi:'', kelemahan:'', mobilisasi:'', jasa_diminta:'', jasa_disarankan:'', jasa_disetujui:'', cms_layanan_id:'', tier_nama:'', pembantu:'', cara_mencuci_baju:'', tanggal_mulai:'' });
      fetchLeadsList();
      fetchLeadsSummary();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menandai Deal'); }
    finally { setSavingDeal(false); }
  };

  const handleMarkBatal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batalTarget) return;
    setSavingBatal(true);
    try {
      await apiClient.patch('/internal/cc/leads/'+batalTarget.id+'/batal', { alasan_batal: alasanBatal });
      setBatalTarget(null);
      setAlasanBatal('');
      fetchLeadsList();
      fetchLeadsSummary();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menandai Batal'); }
    finally { setSavingBatal(false); }
  };

  const handleMarkGantung = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gantungTarget) return;
    setSavingGantung(true);
    try {
      await apiClient.patch('/internal/cc/leads/'+gantungTarget.id+'/gantung', { alasan_status: alasanGantung ? [alasanGantung] : [] });
      setGantungTarget(null);
      setAlasanGantung('');
      fetchLeadsList();
      fetchLeadsSummary();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menandai Gantung'); }
    finally { setSavingGantung(false); }
  };

  const fetchDealLeads = () => {
    setLoadingDealList(true);
    // status 1 (Deal) + 4 (Stop) supaya leads yang di-STOP tetap tampil di tab Deal
    // dengan tombol Lanjutkan, bukan hilang begitu saja.
    apiClient.get('/internal/cc/leads?status=1,4').then((r: any) => {
      setDealLeadsList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => setDealLeadsList([])).finally(() => setLoadingDealList(false));
    if (mitraList.length === 0) fetchOrders();
  };

  const fetchExchangeList = () => {
    setLoadingExchangeList(true);
    apiClient.get('/internal/cc/leads-exchange').then((r: any) => {
      setExchangeList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => setExchangeList([])).finally(() => setLoadingExchangeList(false));
  };

  // koreksi tanggal exchange yg telat diinput
  const handleUbahTanggalExchange = async (item: any, tgl: string) => {
    if (!tgl || !confirm('Ubah tanggal exchange ' + (item.nomor||'') + ' menjadi ' + new Date(tgl).toLocaleDateString('id-ID') + '?')) return;
    try {
      await apiClient.patch('/internal/cc/leads-exchange/'+item.id+'/tanggal', { exchanged_at: tgl });
      fetchExchangeList();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal mengubah tanggal exchange'); }
  };

  const handleLogExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exchangeTarget) return;
    setSavingExchange(true);
    try {
      await apiClient.post('/internal/cc/leads/'+exchangeTarget.id+'/exchange', {
        mitra_baru_id: exchangeMitraId,
        alasan: exchangeAlasan,
        honor_mitra_baru: exchangeHonorBaru || undefined,
        uang_cuti_mitra_baru: exchangeUangCutiBaru || undefined,
        biaya_transport: exchangeBiayaTransport || 0,
        exchanged_at: exchangeTanggal || undefined,
      });
      setExchangeTarget(null);
      setExchangeMitraId('');
      setExchangeAlasan('');
      setExchangeHonorBaru('');
      setExchangeUangCutiBaru('');
      setExchangeBiayaTransport(''); setExchangeTanggal('');
      fetchDealLeads();
      fetchExchangeList();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal mencatat Exchange'); }
    finally { setSavingExchange(false); }
  };

  // TAMBAH (di modal Log Exchange): buat order baru (Nomor Order baru), data Cust/PJ &
  // Pasien/Klien di-copy dari leads ini, langsung buka Form Proses utk order barunya.
  const handleTambahOrderBaru = async (item: any) => {
    if (!confirm('Buat order baru dengan Nomor Order baru? Data Cust/PJ & Pasien/Klien akan disalin dari order ini (' + (item.nomor||'-') + ').')) return;
    setCreatingNewOrderId(item.id);
    try {
      const r: any = await apiClient.post('/internal/cc/leads/'+item.id+'/duplicate');
      setExchangeTarget(null);
      setExchangeMitraId('');
      setExchangeAlasan('');
      setExchangeHonorBaru('');
      setExchangeUangCutiBaru('');
      setExchangeBiayaTransport(''); setExchangeTanggal('');
      fetchLeadsList();
      fetchLeadsSummary();
      const newLead = r.data?.data;
      if (newLead) setLeadDetail({ type:'lead', item: newLead });
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal membuat order baru'); }
    finally { setCreatingNewOrderId(null); }
  };

  // STOP: leads yg sudah Deal ditandai selesai kontrak (sudah tidak pakai jasa lagi).
  const handleStopLead = async (item: any) => {
    if (!confirm('Tandai STOP untuk ' + (item.nama_leads||'leads ini') + '? Artinya sudah selesai kontrak memakai jasa Mikala. Bisa dilanjutkan kembali kapan saja lewat tombol Lanjutkan.')) return;
    setStoppingId(item.id);
    try {
      await apiClient.patch('/internal/cc/leads/'+item.id+'/stop');
      setLeadDetail(null);
      fetchDealLeads();
      fetchLeadsSummary();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menandai STOP'); }
    finally { setStoppingId(null); }
  };

  // Lanjutkan: leads yg sebelumnya di-STOP, dibuka lagi sebagai order layanan baru dgn
  // nomor & data yang sama (kembali ke status Proses / Form Proses).
  const handleLanjutkanLead = async (item: any) => {
    if (!confirm('Lanjutkan order ' + (item.nomor||'-') + '? Nomor & data akan tetap sama, kembali berstatus Proses.')) return;
    setLanjutkanId(item.id);
    try {
      const r: any = await apiClient.patch('/internal/cc/leads/'+item.id+'/lanjutkan');
      fetchDealLeads();
      fetchLeadsList();
      fetchLeadsSummary();
      const updated = r.data?.data;
      if (updated) setLeadDetail({ type:'lead', item: updated });
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal melanjutkan leads'); }
    finally { setLanjutkanId(null); }
  };

  const handleDownloadAdendum = async (exchangeId: number, nomor?: string) => {
    setDownloadingAdendumId(exchangeId);
    try {
      const r: any = await apiClient.get('/internal/cc/leads-exchange/'+exchangeId+'/adendum/download', { responseType: 'blob' });
      downloadBlob(new Blob([r.data], { type: 'application/pdf' }), 'adendum-'+(nomor||exchangeId)+'.pdf');
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal membuat Adendum'); }
    finally { setDownloadingAdendumId(null); }
  };

  const handleTagihBiayaTransport = async (exchangeItem: any) => {
    setTagihingTransportId(exchangeItem.id);
    try {
      await apiClient.post('/internal/cc/leads-exchange/'+exchangeItem.id+'/tagih-transport');
      const r: any = await apiClient.get('/internal/cc/leads-exchange/'+exchangeItem.id+'/invoice-transport/download', { responseType: 'blob' });
      downloadBlob(new Blob([r.data], { type: 'application/pdf' }), 'invoice-transport-'+(exchangeItem.nomor||exchangeItem.id)+'.pdf');
      fetchExchangeList();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menagih Biaya Transport'); }
    finally { setTagihingTransportId(null); }
  };

  const handleSaveDownloadKontrak = async (item: any) => {
    setSavingKontrak(true);
    try {
      await apiClient.patch('/internal/cc/leads/'+item.id+'/kontrak', {
        biaya_transport: kontrakBiayaTransport || 0,
        catatan_revisi_kontrak: kontrakCatatan,
      });
      const r: any = await apiClient.get('/internal/cc/leads/'+item.id+'/kontrak/download', { responseType: 'blob' });
      downloadBlob(new Blob([r.data], { type: 'application/pdf' }), 'kontrak-'+(item.nomor||item.id)+'.pdf');
      fetchDealLeads();
      fetchLeadsList();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal membuat Kontrak'); }
    finally { setSavingKontrak(false); }
  };

  // Koreksi Jenis Layanan/Tier utk leads yg sudah Deal, supaya kehitung benar di tabel
  // ringkasan tab Layanan (kadang cms_layanan_id/tier_nama kosong/keliru dari data lama).
  const handleSaveKoreksiLayanan = async (item: any) => {
    setSavingKoreksiLayanan(true);
    try {
      const l = cmsLayananList.find((x: any) => String(x.id) === String(koreksiLayananId));
      const r: any = await apiClient.patch('/internal/cc/leads/'+item.id+'/layanan', {
        cms_layanan_id: koreksiLayananId || undefined,
        tier_nama: koreksiTierNama,
        jasa_disetujui: koreksiTierNama ? `${l?.nama||''} - ${koreksiTierNama}` : (l?.nama || item.jasa_disetujui),
      });
      const updated = r.data?.data;
      if (updated) setLeadDetail({ type:'lead', item: updated });
      fetchDealLeads();
      fetchLeadsSummary();
      alert('Jenis Layanan/Tier berhasil diperbarui');
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal memperbarui Jenis Layanan/Tier'); }
    finally { setSavingKoreksiLayanan(false); }
  };

  const handleSaveTglMulai = async (item: any) => {
    setSavingKoreksiLayanan(true);
    try {
      const r: any = await apiClient.patch('/internal/cc/leads/'+item.id+'/layanan', { tanggal_mulai: koreksiTglMulai });
      const updated = r.data?.data;
      if (updated) setLeadDetail({ type:'lead', item: updated });
      fetchDealLeads();
      alert('Tanggal mulai kerja berhasil diperbarui');
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal memperbarui tanggal mulai kerja'); }
    finally { setSavingKoreksiLayanan(false); }
  };

  const handleDownloadKontrak2 = async (item: any) => {
    setDownloadingKontrak2(true);
    try {
      const r: any = await apiClient.get('/internal/cc/leads/'+item.id+'/kontrak2/download', { responseType: 'blob' });
      downloadBlob(new Blob([r.data], { type: 'application/pdf' }), 'kontrak2-'+(item.nomor||item.id)+'.pdf');
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal membuat Kontrak 2'); }
    finally { setDownloadingKontrak2(false); }
  };

  const handleDownloadKontrak3 = async (item: any) => {
    setDownloadingKontrak3(true);
    try {
      const r: any = await apiClient.get('/internal/cc/leads/'+item.id+'/kontrak3/download', { responseType: 'blob' });
      downloadBlob(new Blob([r.data], { type: 'application/pdf' }), 'kontrak3-'+(item.nomor||item.id)+'.pdf');
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal membuat Kontrak 3'); }
    finally { setDownloadingKontrak3(false); }
  };

  const handleSaveEditLead = async (item: any) => {
    if (!editLeadForm) return;
    setSavingEditLead(true);
    try {
      const payload = { ...editLeadForm, alat_medis: (editLeadForm.alat_medis || []).filter((x: string) => x && x.trim()) };
      await apiClient.patch('/internal/cc/leads/'+item.id, payload);
      fetchLeadsList();
      fetchLeadsSummary();
      setLeadDetail(null);
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menyimpan perubahan'); }
    finally { setSavingEditLead(false); }
  };

  const handleTagihBiayaAdmin = async (item: any) => {
    setTagihingAdmin(true);
    try {
      await apiClient.post('/internal/cc/leads/'+item.id+'/tagih-admin');
      const r: any = await apiClient.get('/internal/cc/leads/'+item.id+'/invoice-admin/download', { responseType: 'blob' });
      downloadBlob(new Blob([r.data], { type: 'application/pdf' }), 'invoice-admin-'+(item.nomor||item.id)+'.pdf');
      fetchDealLeads();
      fetchLeadsList();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menagih Biaya Admin'); }
    finally { setTagihingAdmin(false); }
  };

  const handleProsesRefund = async (item: any) => {
    if (!refundForm.refund_amount || Number(refundForm.refund_amount) <= 0) { alert('Isi jumlah refund dulu'); return; }
    setRefundingId(item.id);
    try {
      await apiClient.post('/internal/cc/leads/'+item.id+'/refund', refundForm);
      alert('Refund berhasil dicatat');
      setRefundForm({ refund_amount:'', refund_catatan:'' });
      fetchDealLeads();
      fetchLeadsList();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal memproses refund'); }
    finally { setRefundingId(null); }
  };

  const handleExportXls = () => {
    const stamp = new Date().toISOString().slice(0,10);
    if (activeTab === 'layanan') {
      const rows = (leadsSummary?.by_layanan || []).map((r: any, i: number) => [i+1, r.layanan_nama, r.tier_nama||'-', r.leads, r.deal, r.loss, r.exchange]);
      exportRowsToXls('cc-layanan-'+stamp+'.xls', ['No','Jenis Layanan','Tier','Leads','Deal','Loss','Exchange'], rows);
    } else if (activeTab === 'deal') {
      // Kolom mengikuti sheet "Deal" (Form Pemesanan Mitra) di Tabel 2 - Leads.xlsx: sama seperti
      // kolom Leads, ditambah field khusus tahap Deal (kondisi klinis, negosiasi jasa, data mitra).
      // Data yang di-export sesuai filter search per kolom yang lagi aktif di tabel.
      const rows = applyColFilters(dealLeadsList, dealColFilters, dealGetters).map((item: any, i: number) => {
        let almed: string[] = [];
        try { const parsed = typeof item.alat_medis === 'string' ? JSON.parse(item.alat_medis) : item.alat_medis; almed = Array.isArray(parsed) ? parsed : []; } catch { almed = []; }
        let alasanStatus: string[] = [];
        try { const parsed = typeof item.alasan_status === 'string' ? JSON.parse(item.alasan_status) : item.alasan_status; alasanStatus = Array.isArray(parsed) ? parsed : []; } catch { alasanStatus = []; }
        const usia = calcUsiaFromDob(item.tanggal_lahir_klien);
        return [
          i+1,
          item.nomor_deal||'-', item.nik||'-',
          item.created_at?new Date(item.created_at).toLocaleDateString('id-ID'):'-', item.creator?.name||'-',
          item.nama_leads||'-', item.no_ktp_cust_pj||'-', item.alamat_cust_pj||'-', item.no_rumah||'-', item.kontak||'-', item.hubungan_dengan_pasien||'-', item.email_cust_pj||'-',
          item.nama_pasien||'-', item.tanggal_lahir_klien?new Date(item.tanggal_lahir_klien).toLocaleDateString('id-ID'):'-', item.no_wa_klien||'-', usia!=null?usia:'-', item.tinggi_badan||'-', item.berat_badan||'-', item.jenis_kelamin_klien||'-', item.alamat_klien||'-', item.alamat_klien_2||'-',
          almed[0]||'-', almed[1]||'-', almed[2]||'-', almed[3]||'-', almed[4]||'-',
          item.diagnosis_awal||'-', item.deskripsi_diagnosa||'-',
          item.kesadaran||'-', item.komunikasi||'-', item.kelemahan||'-', item.mobilisasi||'-',
          item.referensi_tipe||'-', item.nama_referensi||'-', item.kontak_referensi||'-',
          getLeadStatusDisplay(item).label,
          alasanStatus[0]||item.alasan_batal||'-', alasanStatus[1]||'-', alasanStatus[2]||'-', alasanStatus[3]||'-', alasanStatus[4]||'-',
          item.jasa_diminta||'-', item.jasa_disarankan||'-', item.jasa_disetujui||'-', item.pembantu||'-', item.cara_mencuci_baju||'-',
          item.mitra?.user?.name||'-', item.mitra_nim||'-', item.biaya_admin||'-', item.honor_mitra||'-', item.management_fee||'-', item.uang_cuti_mitra||'-',
        ];
      });
      exportRowsToXls('cc-deal-'+stamp+'.xls', [
        'No','E-Ticket Order Deal','NIK',
        'Tgl. Order','PIC Leads',
        'Nama Cust/PJ','No. Identitas (KTP)','Alamat Cust/PJ','No. Rumah','No. Whatsapp','Hubungan Dengan Pasien','E-Mail',
        'Nama Klien','Tgl. Lahir Klien','No. Whatsapp Klien','Usia','TB','BB','Jenis Kelamin','Alamat Klien/Pasien 1','Alamat Klien/Pasien 2',
        'Almed 1','Almed 2','Almed 3','Almed 4','Almed 5',
        'Diagnosa','Deskripsi Diagnosa Klien/Pasien',
        'Kesadaran','Komunikasi','Kelemahan','Mobilisasi',
        'Referensi','Nama Referensi','Nomor Telp/WA Referensi',
        'Status','Alasan/Keterangan Status 1','Alasan/Keterangan Status 2','Alasan/Keterangan Status 3','Alasan/Keterangan Status 4','Alasan/Keterangan Status 5',
        'Jasa Diminta','Jasa Disarankan','Jasa Disetujui','Pembantu','Cara Mencuci Baju',
        'Nama Mitra','No. Induk Mitra (NIM)','Biaya Admin','Honor Mitra','Manajemen Fee','Uang Cuti Mitra',
      ], rows);
    } else if (activeTab === 'exchange') {
      const rows = applyColFilters(exchangeList, exchangeColFilters, exchangeGetters).map((item: any, i: number) => [i+1, item.nomor||'-', item.lead?.nama_leads||'-', item.mitra_lama?.user?.name||'-', item.mitra_baru?.user?.name||'-', item.alasan||'-', item.exchanged_at?new Date(item.exchanged_at).toLocaleDateString('id-ID'):'-']);
      exportRowsToXls('cc-exchange-'+stamp+'.xls', ['No','NIM','Leads','Mitra Lama','Mitra Baru','Alasan','Tanggal'], rows);
    } else {
      const source = applyColFilters(leadsList.filter((item: any) => {
        if (leadsStatusFilter !== '' && String(item.status) !== leadsStatusFilter) return false;
        if (!cocokDrill(item)) return false;
        return true;
      }), leadsColFilters, leadsGetters);
      // Kolom mengikuti persis Tabel 2 - Leads (excel): No. Order, Tgl. Order, PIC Leads, Data
      // Cust/PJ, Data Klien/Pasien, Referensi, Status, Alasan/Keterangan Status 1-5.
      const rows = source.map((item: any, i: number) => {
        let almed: string[] = [];
        try { const parsed = typeof item.alat_medis === 'string' ? JSON.parse(item.alat_medis) : item.alat_medis; almed = Array.isArray(parsed) ? parsed : []; } catch { almed = []; }
        let alasanStatus: string[] = [];
        try { const parsed = typeof item.alasan_status === 'string' ? JSON.parse(item.alasan_status) : item.alasan_status; alasanStatus = Array.isArray(parsed) ? parsed : []; } catch { alasanStatus = []; }
        const usia = calcUsiaFromDob(item.tanggal_lahir_klien);
        return [
          i+1,
          item.nomor||'-',
          item.created_at?new Date(item.created_at).toLocaleDateString('id-ID'):'-',
          item.creator?.name||'-',
          item.nama_leads||'-', item.alamat_cust_pj||'-', item.no_rumah||'-', item.kontak||'-',
          item.nama_pasien||'-', item.tanggal_lahir_klien?new Date(item.tanggal_lahir_klien).toLocaleDateString('id-ID'):'-', usia!=null?usia:'-', item.tinggi_badan||'-', item.berat_badan||'-', item.jenis_kelamin_klien||'-', item.alamat_klien||'-', item.alamat_klien_2||'-',
          almed[0]||'-', almed[1]||'-', almed[2]||'-', almed[3]||'-', almed[4]||'-',
          item.diagnosis_awal||'-', item.deskripsi_diagnosa||'-',
          item.referensi_tipe||'-', item.nama_referensi||'-', item.kontak_referensi||'-',
          getLeadStatusDisplay(item).label,
          alasanStatus[0]||item.alasan_batal||'-', alasanStatus[1]||'-', alasanStatus[2]||'-', alasanStatus[3]||'-', alasanStatus[4]||'-',
        ];
      });
      exportRowsToXls('cc-leads-'+stamp+'.xls', [
        'No','No. Order','Tgl. Order','PIC Leads',
        'Nama Cust/PJ','Alamat Cust/PJ','No. Rumah','No. Whatsapp',
        'Nama Klien','Tgl. Lahir Klien','Usia','TB','BB','Jenis Kelamin','Alamat Klien/Pasien 1','Alamat Klien/Pasien 2',
        'Almed 1','Almed 2','Almed 3','Almed 4','Almed 5',
        'Diagnosa','Deskripsi Diagnosa Klien/Pasien',
        'Referensi','Nama Referensi','Nomor Telp/WA Referensi',
        'Status','Alasan/Keterangan Status 1','Alasan/Keterangan Status 2','Alasan/Keterangan Status 3','Alasan/Keterangan Status 4','Alasan/Keterangan Status 5',
      ], rows);
    }
  };

  const fetchPasien = () => {
    apiClient.get('/internal/cc/klien').then((r: any) => {
      const d = r.data?.data;
      const list = Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : [];
      setPasienList(list);
    }).catch(() => {});
  };

  const fetchFeedback = () => {
    apiClient.get('/internal/cc/feedback').then((r: any) => {
      setFeedbackList(Array.isArray(r.data?.data) ? r.data.data : []);
    }).catch(() => {});
  };

  const fetchReport = () => {
    setLoadingReport(true);
    Promise.all([
      apiClient.get('/internal/cc/report/handling'),
      apiClient.get('/internal/cc/report/deal'),
      apiClient.get('/internal/cc/report/loss'),
    ]).then(([handling, deal, loss]: any) => {
      setReport({
        handling: handling.data?.data,
        deal: deal.data?.data,
        loss: loss.data?.data,
      });
      setLoadingReport(false);
    }).catch(() => setLoadingReport(false));
  };

  const handleAssignMitra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignOrderId) return;
    setSavingAssign(true);
    try {
      await apiClient.patch('/internal/cc/layanan/'+assignOrderId+'/assign', { mitra_id: assignMitraId });
      setShowAssign(false);
      setAssignOrderId(null);
      setAssignMitraId('');
      fetchOrders();
      fetchAll();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal assign mitra'); }
    finally { setSavingAssign(false); }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOrder(true);
    try {
      await apiClient.post('/internal/cc/layanan', formOrder);
      setShowFormOrder(false);
      setFormOrder({ klien_id:'', pasien_id:'', mitra_id:'', layanan_type:'homecare_harian', tanggal_mulai:'', tanggal_selesai:'', lokasi:'', harga_per_shift:'0', total_shift:'1', deskripsi:'' });
      fetchOrders();
      fetchAll();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal membuat order'); }
    finally { setSavingOrder(false); }
  };

  const handleRegisterKlien = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKlien(true);
    try {
      await apiClient.post('/internal/cc/registrasi/klien', {
        name: formKlien.nama, email: formKlien.email, phone: formKlien.phone,
        password: formKlien.password, alamat: formKlien.alamat,
        kota: formKlien.kota, provinsi: formKlien.provinsi, tipe: formKlien.tipe,
      });
      setShowFormKlien(false);
      setKredensial({ name: formKlien.nama, email: formKlien.email, password: formKlien.password });
      setFormKlien({ nama:'', email:'', phone:'', alamat:'', kota:'', provinsi:'', tipe:'individu', password:'password123' });
      fetchAll();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal mendaftar klien'); }
    finally { setSavingKlien(false); }
  };

  const handleRegisterPasien = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPasien(true);
    try {
      await apiClient.post('/internal/cc/registrasi/pasien', formPasien);
      setShowFormPasien(false);
      setFormPasien({ klien_id:'', nama_lengkap:'', tanggal_lahir:'', jenis_kelamin:'L', golongan_darah:'', alamat:'', riwayat_penyakit:'', alergi:'', kontak_darurat_nama:'', kontak_darurat_phone:'', kontak_darurat_relasi:'keluarga' });
      alert('Pasien berhasil didaftarkan!');
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal mendaftar pasien'); }
    finally { setSavingPasien(false); }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFeedback(true);
    try {
      await apiClient.post('/internal/cc/feedback', formFeedback);
      setShowFormFeedback(false);
      setFormFeedback({ klien_id:'', rating:'5', catatan:'', tipe:'layanan' });
      fetchFeedback();
    } catch (err: any) { alert(err.response?.data?.message || 'Gagal menyimpan feedback'); }
    finally { setSavingFeedback(false); }
  };

  const updateLayananStatus = async (id: number, status: string) => {
    try {
      await apiClient.patch('/internal/cc/layanan/' + id + '/status', { status });
      fetchAll();
      if (detail) setDetail({ ...detail, status });
    } catch {}
  };

  const layananFiltered = layanan.filter((l:any) => JSON.stringify(l).toLowerCase().includes(search.toLowerCase()));
  const klienFiltered = klien.filter((k:any) => JSON.stringify(k).toLowerCase().includes(search.toLowerCase()));
  const layananPg = usePagination(layananFiltered, 20, [search, activeTab]);
  // Pagination tabel tab Layanan/Leads/Deal/Exchange. List-nya dihitung di dalam IIFE per tab
  // (tidak bisa pakai hook usePagination di sana), jadi halaman disimpan per tab di sini dan
  // dipotong via helper tabPage(); otomatis balik ke hal 1 saat tab/filter berubah.
  const TAB_PER_PAGE = 20;
  const [tabPageNo, setTabPageNo] = useState<Record<string, number>>({});
  useEffect(() => { setTabPageNo({}); }, [activeTab, search, leadsStatusFilter, layananDrillFilter, dealColFilters, exchangeColFilters, leadsColFilters]);
  const tabPage = <T,>(key: string, list: T[]) => {
    const totalPages = Math.max(1, Math.ceil(list.length / TAB_PER_PAGE));
    const page = Math.min(tabPageNo[key] || 1, totalPages);
    const offset = (page - 1) * TAB_PER_PAGE;
    return { rows: list.slice(offset, offset + TAB_PER_PAGE), offset, page, totalPages, total: list.length,
             setPage: (p: number) => setTabPageNo(prev => ({ ...prev, [key]: p })) };
  };
  const klienPg = usePagination(klienFiltered, 20, [search, activeTab]);

  const inp = { width:'100%', padding:'9px 12px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'10px', color:'var(--text)', fontSize:'13px', outline:'none' };
  const cardStyle = { background:'var(--glass)', backdropFilter:'blur(20px)', border:'1px solid var(--glass-border)', borderRadius:'20px', overflow:'hidden' };

  const selectedKlienForLead = klien.find((k: any) => String(k.id) === String(formLead.klien_id));
  const klienSearchResults = klienSearch.trim().length >= 2
    ? klien.filter((k: any) => JSON.stringify(k).toLowerCase().includes(klienSearch.trim().toLowerCase())).slice(0, 8)
    : [];

  const selectedReferensiKlien = klien.find((k: any) => String(k.id) === String(formLead.referensi_klien_id));
  const referensiSearchResults = referensiSearch.trim().length >= 2
    ? klien.filter((k: any) => JSON.stringify(k).toLowerCase().includes(referensiSearch.trim().toLowerCase())).slice(0, 8)
    : [];

  const selectedMitraReferensi = allMitraList.find((m: any) => String(m.id) === String(formLead.referensi_mitra_id));
  const mitraReferensiSearchResults = mitraReferensiSearch.trim().length >= 2
    ? allMitraList.filter((m: any) => (m.user?.name || '').toLowerCase().includes(mitraReferensiSearch.trim().toLowerCase())).slice(0, 8)
    : [];

  const editSelectedKlien = editLeadForm ? klien.find((k: any) => String(k.id) === String(editLeadForm.klien_id)) : null;
  const editKlienSearchResults = editKlienSearch.trim().length >= 2
    ? klien.filter((k: any) => JSON.stringify(k).toLowerCase().includes(editKlienSearch.trim().toLowerCase())).slice(0, 8)
    : [];
  const editSelectedReferensiKlien = editLeadForm ? klien.find((k: any) => String(k.id) === String(editLeadForm.referensi_klien_id)) : null;
  const editReferensiSearchResults = editReferensiSearch.trim().length >= 2
    ? klien.filter((k: any) => JSON.stringify(k).toLowerCase().includes(editReferensiSearch.trim().toLowerCase())).slice(0, 8)
    : [];
  const editSelectedMitraReferensi = editLeadForm ? allMitraList.find((m: any) => String(m.id) === String(editLeadForm.referensi_mitra_id)) : null;
  const editMitraReferensiSearchResults = editMitraReferensiSearch.trim().length >= 2
    ? allMitraList.filter((m: any) => (m.user?.name || '').toLowerCase().includes(editMitraReferensiSearch.trim().toLowerCase())).slice(0, 8)
    : [];

  return (
    <div className="space-y-4">
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'10px' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:700, color:'var(--text)' }}>Customer Care</h1>
          <p style={{ color:'var(--text3)', fontSize:'13px' }}>Kelola layanan, klien & pasien</p>
        </div>
        {/* +Leads & Laporan tampil di semua 4 tabs (Layanan/Leads/Deal/Exchange), sesuai file */}
        <div style={{ display:'flex', gap:'8px' }}>
          <button onClick={() => { setShowFormLead(true); if (cmsLayananList.length === 0) fetchCmsLayananCatalog(); }} style={{ display:'flex', alignItems:'center', gap:'6px', padding:'9px 16px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
            <Plus size={15}/>Leads
          </button>
          <button onClick={() => router.push('/customer-care/laporan')} style={{ display:'flex', alignItems:'center', gap:'6px', padding:'9px 16px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
            <FileText size={15}/>Laporan
          </button>
          <button onClick={() => setShowResetPw(true)} title="Buat akun apps Klien + PIN untuk Deal, atau reset PIN klien yang lupa" style={{ display:'flex', alignItems:'center', gap:'6px', padding:'9px 14px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:'12px', color:'#d97706', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
            <KeyRound size={15}/>Akun & PIN Klien
          </button>
        </div>
        {showResetPw && <ResetPasswordAkunModal role="klien" onClose={() => setShowResetPw(false)} />}
      </div>

      {/* Summary cards Leads - selalu tampil, di semua tabs (Layanan/Leads/Klien/Pasien/Feedback/Report), bukan cuma milik tab Leads */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px,1fr))', gap:'12px' }}>
        {[
          { icon: Briefcase,  label:'Total Pasien',     value: leadsSummary?.total_pasien ?? 0,          gradient:'linear-gradient(135deg, #ec4899, #8b5cf6)' },
          { icon: TrendingUp, label:'Pasien Aktif',     value: leadsSummary?.total_pasien_aktif ?? 0,     gradient:'linear-gradient(135deg, #10b981, #059669)' },
          { icon: XCircle,    label:'Pasien Non Aktif', value: leadsSummary?.total_pasien_non_aktif ?? 0, gradient:'linear-gradient(135deg, #ef4444, #b91c1c)' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={{ background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'16px', padding:'16px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
                <div style={{ width:'40px', height:'40px', borderRadius:'12px', background:s.gradient, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <Icon size={18} color="white" />
                </div>
                <div>
                  <p style={{ color:'var(--text3)', fontSize:'11px' }}>{s.label}</p>
                  <p style={{ fontWeight:700, fontSize:'20px', color:'var(--text)' }}>{s.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              style={{ display:'flex', alignItems:'center', gap:'6px', padding:'8px 14px', borderRadius:'12px', fontSize:'13px', fontWeight:600, cursor:'pointer', background: activeTab===t.key ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'var(--glass)', color: activeTab===t.key ? 'white' : 'var(--text2)', border: activeTab===t.key ? 'none' : '1px solid var(--border)' }}>
              <Icon size={14}/>{t.label}
            </button>
          );
        })}
      </div>

      {/* TAB LAYANAN (breakdown Leads/Deal/Loss/Exchange per Jenis Layanan x Tier, sesuai file) */}
      {activeTab === 'layanan' && (
        <div style={cardStyle}>
          {loadingLeads ? (
            <div style={{ padding:'20px' }}>{[1,2,3].map(i => <div key={i} style={{ background:'var(--glass)', borderRadius:'10px', height:'52px', marginBottom:'8px' }} />)}</div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'700px' }}>
                <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                  {['No','Jenis Layanan','Tier','Leads','Deal','Loss','Exchange','Action'].map(h => (
                    <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {(() => { const pg = tabPage('layanan', leadsSummary?.by_layanan || []); return pg.rows.map((row: any, i: number) => (
                    <tr key={pg.offset + i} style={{ borderBottom:'1px solid var(--border)' }}>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text3)', fontWeight:600 }}>{pg.offset + i + 1}</td>
                      <td style={{ padding:'12px 16px', fontSize:'13px', fontWeight:600, color: row.mode === 'tanpa_layanan' ? '#f59e0b' : 'var(--text)', fontStyle: row.mode === 'tanpa_layanan' ? 'italic' : 'normal' }}>{row.layanan_nama}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color: row.mode === 'tanpa_tier' ? '#f59e0b' : 'var(--text2)', fontStyle: row.mode === 'tanpa_tier' ? 'italic' : 'normal' }}>
                        {row.tier_nama || '-'}
                        {ketGajiTier(row.layanan_nama, row.tier_nama) && <span style={{ display:'block', fontSize:'11px', color:'var(--text3)' }}>{ketGajiTier(row.layanan_nama, row.tier_nama)}</span>}
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{row.leads}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'#10b981', fontWeight:600 }}>{row.deal}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'#ef4444', fontWeight:600 }}>{row.loss}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{row.exchange}</td>
                      <td style={{ padding:'12px 16px' }}>
                        <button onClick={() => { setLayananDrillFilter({ layanan_id: row.layanan_id, tier_nama: row.tier_nama, label: row.layanan_nama + (row.tier_nama ? ' · '+row.tier_nama : ''), mode: row.mode, tier_dikenal: row.tier_dikenal }); setLeadsStatusFilter(''); setActiveTab('leads'); }}
                          style={{ display:'inline-flex', alignItems:'center', gap:'4px', padding:'5px 12px', background:'rgba(236,72,153,0.1)', border:'1px solid rgba(236,72,153,0.2)', borderRadius:'8px', color:'#ec4899', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                          <Eye size={12}/>Detail
                        </button>
                      </td>
                    </tr>
                  )); })()}
                </tbody>
              </table>
              {(!leadsSummary?.by_layanan || leadsSummary.by_layanan.length === 0) && (
                <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Belum ada data layanan</div>
              )}
              {(() => { const pg = tabPage('layanan', leadsSummary?.by_layanan || []); return <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} onPageChange={pg.setPage} label="layanan" />; })()}
            </div>
          )}
        </div>
      )}

      {/* TAB LEADS (unified: 1 tabel Leads, Status = link ke Detail; card summary sudah dipindah ke atas tabs) */}
      {activeTab === 'leads' && (() => {
        const filteredLeads = applyColFilters(leadsList.filter((item: any) => {
          if (leadsStatusFilter !== '' && String(item.status) !== leadsStatusFilter) return false;
          if (!cocokDrill(item)) return false;
          return true;
        }), leadsColFilters, leadsGetters);
        const leadsPg = tabPage('leads', filteredLeads);
        return (
          <div className="space-y-3">
            {/* Filter status + export (gantikan baris sub-tab) */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'8px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap' }}>
                <select value={leadsStatusFilter} onChange={e => setLeadsStatusFilter(e.target.value)} style={{ ...inp, width:'auto', minWidth:'170px' }}>
                  <option value="">Semua Status</option>
                  <option value="0">Proses</option>
                  <option value="1">Deal</option>
                  <option value="2">Batal</option>
                  <option value="3">Gantung</option>
                </select>
                {layananDrillFilter && (
                  <span style={{ display:'inline-flex', alignItems:'center', gap:'6px', background:'rgba(236,72,153,0.1)', border:'1px solid rgba(236,72,153,0.2)', borderRadius:'8px', padding:'6px 10px', fontSize:'12px', color:'#ec4899', fontWeight:600 }}>
                    {layananDrillFilter.label}
                    <button onClick={() => setLayananDrillFilter(null)} style={{ background:'none', border:'none', cursor:'pointer', color:'#ec4899', display:'flex' }}><X size={12}/></button>
                  </span>
                )}
              </div>
              <button onClick={handleExportXls} style={{ display:'flex', alignItems:'center', gap:'6px', padding:'7px 14px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', color:'var(--text2)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                <Download size={13}/>.xls
              </button>
            </div>

            {/* Tabel Leads unified */}
            <div style={cardStyle}>
              {loadingLeadsList ? (
                <div style={{ padding:'20px' }}>{[1,2,3].map(i => <div key={i} style={{ background:'var(--glass)', borderRadius:'10px', height:'52px', marginBottom:'8px' }} />)}</div>
              ) : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'900px' }}>
                    <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                      <ThSearch label="No" />
                      <ThSearch label="No Order" value={leadsColFilters.nomor} onChange={v => setLeadsColFilters(f => ({ ...f, nomor: v }))} />
                      <ThSearch label="Tanggal Order" value={leadsColFilters.tanggal} onChange={v => setLeadsColFilters(f => ({ ...f, tanggal: v }))} />
                      <ThSearch label="Nama Klien" value={leadsColFilters.nama_klien} onChange={v => setLeadsColFilters(f => ({ ...f, nama_klien: v }))} />
                      <ThSearch label="Alamat Klien" value={leadsColFilters.alamat_klien} onChange={v => setLeadsColFilters(f => ({ ...f, alamat_klien: v }))} />
                      <ThSearch label="Nama Cust/PJ" value={leadsColFilters.nama_cust} onChange={v => setLeadsColFilters(f => ({ ...f, nama_cust: v }))} />
                      <ThSearch label="Alamat Cust/PJ" value={leadsColFilters.alamat_cust} onChange={v => setLeadsColFilters(f => ({ ...f, alamat_cust: v }))} />
                      <ThSearch label="No WA Cust/PJ" value={leadsColFilters.kontak} onChange={v => setLeadsColFilters(f => ({ ...f, kontak: v }))} />
                      <ThSearch label="Status" value={leadsColFilters.status} onChange={v => setLeadsColFilters(f => ({ ...f, status: v }))} />
                    </tr></thead>
                    <tbody>
                      {leadsPg.rows.map((item: any, i: number) => {
                        const s = getLeadStatusDisplay(item);
                        const Icon = s.icon;
                        return (
                          <tr key={item.id||i} style={{ borderBottom:'1px solid var(--border)' }}>
                            <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text3)', fontWeight:600 }}>{leadsPg.offset + i + 1}</td>
                            <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.nomor||'-'}</td>
                            <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID') : '-'}</td>
                            <td style={{ padding:'12px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>{item.nama_pasien||'-'}</td>
                            <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'160px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.alamat_klien||'-'}</td>
                            <td style={{ padding:'12px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>{item.nama_leads||'-'}</td>
                            <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'160px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.alamat_cust_pj||'-'}</td>
                            <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.kontak||'-'}</td>
                            <td style={{ padding:'12px 16px' }}>
                              <button onClick={() => setLeadDetail({ type:'lead', item })} style={{ display:'inline-flex', alignItems:'center', gap:'4px', background:s.bg, color:s.color, border:'1px solid '+s.border, borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                                <Icon size={11}/>{s.label}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filteredLeads.length === 0 && <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Belum ada leads masuk</div>}
                  <Pagination page={leadsPg.page} totalPages={leadsPg.totalPages} total={leadsPg.total} onPageChange={leadsPg.setPage} label="leads" />
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB DEAL (leads yang sudah closing) */}
      {activeTab === 'deal' && (() => {
        const filteredDeal = applyColFilters(dealLeadsList, dealColFilters, dealGetters);
        const dealPg = tabPage('deal', filteredDeal);
        return (
        <div className="space-y-3">
          <div style={{ display:'flex', justifyContent:'flex-end' }}>
            <button onClick={handleExportXls} style={{ display:'flex', alignItems:'center', gap:'6px', padding:'7px 14px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', color:'var(--text2)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
              <Download size={13}/>.xls
            </button>
          </div>
          <div style={cardStyle}>
            {loadingDealList ? (
              <div style={{ padding:'20px' }}>{[1,2,3].map(i => <div key={i} style={{ background:'var(--glass)', borderRadius:'10px', height:'52px', marginBottom:'8px' }} />)}</div>
            ) : (
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'900px' }}>
                  <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                    <ThSearch label="No" />
                    <ThSearch label="NIK" value={dealColFilters.nik} onChange={v => setDealColFilters(f => ({ ...f, nik: v }))} />
                    <ThSearch label="Nama Klien" value={dealColFilters.nama_klien} onChange={v => setDealColFilters(f => ({ ...f, nama_klien: v }))} />
                    <ThSearch label="Alamat Klien" value={dealColFilters.alamat_klien} onChange={v => setDealColFilters(f => ({ ...f, alamat_klien: v }))} />
                    <ThSearch label="Nama Cust/PJ" value={dealColFilters.nama_cust} onChange={v => setDealColFilters(f => ({ ...f, nama_cust: v }))} />
                    <ThSearch label="Alamat Cust/PJ" value={dealColFilters.alamat_cust} onChange={v => setDealColFilters(f => ({ ...f, alamat_cust: v }))} />
                    <ThSearch label="No WA Cust/PJ" value={dealColFilters.kontak} onChange={v => setDealColFilters(f => ({ ...f, kontak: v }))} />
                    <ThSearch label="Diagnosa Awal" value={dealColFilters.diagnosa} onChange={v => setDealColFilters(f => ({ ...f, diagnosa: v }))} />
                    <ThSearch label="Status" value={dealColFilters.status} onChange={v => setDealColFilters(f => ({ ...f, status: v }))} />
                  </tr></thead>
                  <tbody>
                    {dealPg.rows.map((item: any, i: number) => (
                      <tr key={item.id||i} style={{ borderBottom:'1px solid var(--border)' }}>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text3)', fontWeight:600 }}>{dealPg.offset + i + 1}</td>
                        <td style={{ padding:'12px 16px' }}>
                          <button onClick={() => setLeadDetail({ type:'lead', item })} style={{ background:'none', border:'none', cursor:'pointer', fontSize:'12px', fontWeight:700, color:'#ec4899', textDecoration:'underline', padding:0 }}>
                            {item.nik || item.nomor || '-'}
                          </button>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>{item.nama_pasien||'-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'160px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.alamat_klien||'-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>{item.nama_leads||'-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'160px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.alamat_cust_pj||'-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.kontak||'-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'160px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.diagnosis_awal||'-'}</td>
                        <td style={{ padding:'12px 16px' }}>
                          {item.status === 4 ? (
                            <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                              <span style={{ background:'rgba(100,116,139,0.15)', color:'#64748b', border:'1px solid rgba(100,116,139,0.3)', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>STOP</span>
                              <button onClick={() => handleLanjutkanLead(item)} disabled={lanjutkanId === item.id} style={{ padding:'4px 10px', background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'8px', color:'#10b981', fontSize:'11px', fontWeight:600, cursor: lanjutkanId === item.id ? 'not-allowed' : 'pointer', opacity: lanjutkanId === item.id ? 0.6 : 1 }}>
                                {lanjutkanId === item.id ? '...' : 'Lanjutkan'}
                              </button>
                            </div>
                          ) : (() => { const s = getLeadStatusDisplay(item); return (
                            <span style={{ background:s.bg, color:s.color, border:'1px solid '+s.border, borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>{s.label}</span>
                          ); })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredDeal.length === 0 && <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Belum ada leads Deal</div>}
                <Pagination page={dealPg.page} totalPages={dealPg.totalPages} total={dealPg.total} onPageChange={dealPg.setPage} label="deal" />
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* TAB EXCHANGE (histori tukar mitra) */}
      {activeTab === 'exchange' && (() => {
        const filteredExchange = applyColFilters(exchangeList, exchangeColFilters, exchangeGetters);
        const exchangePg = tabPage('exchange', filteredExchange);
        return (
        <div className="space-y-3">
          <div style={{ display:'flex', justifyContent:'flex-end' }}>
            <button onClick={handleExportXls} style={{ display:'flex', alignItems:'center', gap:'6px', padding:'7px 14px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', color:'var(--text2)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
              <Download size={13}/>.xls
            </button>
          </div>
          <div style={cardStyle}>
            {loadingExchangeList ? (
              <div style={{ padding:'20px' }}>{[1,2,3].map(i => <div key={i} style={{ background:'var(--glass)', borderRadius:'10px', height:'52px', marginBottom:'8px' }} />)}</div>
            ) : (
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'700px' }}>
                  <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                    <ThSearch label="No" />
                    <ThSearch label="NIM" value={exchangeColFilters.nomor} onChange={v => setExchangeColFilters(f => ({ ...f, nomor: v }))} />
                    <ThSearch label="Leads" value={exchangeColFilters.leads} onChange={v => setExchangeColFilters(f => ({ ...f, leads: v }))} />
                    <ThSearch label="Mitra Lama" value={exchangeColFilters.mitra_lama} onChange={v => setExchangeColFilters(f => ({ ...f, mitra_lama: v }))} />
                    <ThSearch label="Mitra Baru" value={exchangeColFilters.mitra_baru} onChange={v => setExchangeColFilters(f => ({ ...f, mitra_baru: v }))} />
                    <ThSearch label="Alasan" value={exchangeColFilters.alasan} onChange={v => setExchangeColFilters(f => ({ ...f, alasan: v }))} />
                    <ThSearch label="Tanggal" value={exchangeColFilters.tanggal} onChange={v => setExchangeColFilters(f => ({ ...f, tanggal: v }))} />
                    <ThSearch label="Adendum" />
                    <ThSearch label="Invoice Transport" />
                  </tr></thead>
                  <tbody>
                    {exchangePg.rows.map((item: any, i: number) => (
                      <tr key={item.id||i} style={{ borderBottom:'1px solid var(--border)' }}>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text3)', fontWeight:600 }}>{exchangePg.offset + i + 1}</td>
                        <td style={{ padding:'12px 16px' }}>
                          <button onClick={() => setLeadDetail({ type:'exchange', item })} style={{ background:'none', border:'none', cursor:'pointer', fontSize:'12px', fontWeight:700, color:'#8b5cf6', textDecoration:'underline', padding:0 }}>
                            {item.nomor || '-'}
                          </button>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>
                          {item.lead?.nama_leads || '-'} <span style={{color:'var(--text3)', fontWeight:400}}>({item.lead?.nomor||'-'})</span>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.mitra_lama?.user?.name || '-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.mitra_baru?.user?.name || '-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'200px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.alasan||'-'}</td>
                        <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>
                          <input type="date" title="Klik untuk koreksi tanggal exchange" max={hariIni()}
                            key={item.exchanged_at || 'kosong'}
                            defaultValue={item.exchanged_at ? new Date(item.exchanged_at).toLocaleDateString('en-CA') : ''}
                            onBlur={e => { const lama = item.exchanged_at ? new Date(item.exchanged_at).toLocaleDateString('en-CA') : ''; if (e.target.value !== lama) handleUbahTanggalExchange(item, e.target.value).then(() => { e.target.value = lama; }); }}
                            style={{ background:'transparent', border:'1px solid var(--border)', borderRadius:'6px', padding:'3px 6px', fontSize:'12px', color:'var(--text2)' }} />
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'12px' }}>
                          <button onClick={() => handleDownloadAdendum(item.id, item.nomor_adendum)} disabled={downloadingAdendumId === item.id}
                            style={{ display:'flex', alignItems:'center', gap:'4px', padding:'5px 8px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'8px', color:'#3b82f6', fontSize:'11px', fontWeight:600, cursor: downloadingAdendumId === item.id ? 'not-allowed' : 'pointer', opacity: downloadingAdendumId === item.id ? 0.6 : 1 }}>
                            <FileText size={12}/>{downloadingAdendumId === item.id ? '...' : 'PDF'}
                          </button>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'12px' }}>
                          {item.biaya_transport > 0 ? (
                            <button onClick={() => handleTagihBiayaTransport(item)} disabled={tagihingTransportId === item.id}
                              style={{ display:'flex', alignItems:'center', gap:'4px', padding:'5px 8px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'8px', color:'#f59e0b', fontSize:'11px', fontWeight:600, cursor: tagihingTransportId === item.id ? 'not-allowed' : 'pointer', opacity: tagihingTransportId === item.id ? 0.6 : 1 }}>
                              <FileText size={12}/>{tagihingTransportId === item.id ? '...' : (item.invoice_transport_nomor ? 'Ulang' : 'Tagih')}
                            </button>
                          ) : <span style={{ color:'var(--text3)', fontSize:'11px' }}>-</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredExchange.length === 0 && <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Belum ada histori exchange</div>}
                <Pagination page={exchangePg.page} totalPages={exchangePg.totalPages} total={exchangePg.total} onPageChange={exchangePg.setPage} label="exchange" />
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* TAB KLIEN (nonaktif dari nav utama - kode dibiarkan, tidak lagi punya tombol akses) */}
      {activeTab === 'klien' && (
        <div style={cardStyle}>
          {loading ? (
            <div style={{ padding:'20px' }}>{[1,2,3].map(i => <div key={i} style={{ background:'var(--glass)', borderRadius:'10px', height:'52px', marginBottom:'8px' }} />)}</div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'400px' }}>
                <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                  {['No','Nama','Email','Telepon','Tipe','Status','Aksi'].map(h => (
                    <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {klienPg.paged.map((item: any, i: number) => (
                    <tr key={item.id||i} style={{ borderBottom:'1px solid var(--border)' }}>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text3)', fontWeight:600 }}>{(klienPg.page-1)*klienPg.perPage+i+1}</td>
                      <td style={{ padding:'12px 16px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                          <div style={{ width:'30px', height:'30px', borderRadius:'8px', background:'rgba(236,72,153,0.15)', display:'flex', alignItems:'center', justifyContent:'center', color:'#ec4899', fontSize:'12px', fontWeight:700 }}>
                            {(item.nama_lengkap||item.user?.name||'K')[0].toUpperCase()}
                          </div>
                          <p style={{ fontWeight:600, fontSize:'13px', color:'var(--text)' }}>{item.nama_lengkap||item.user?.name||'-'}</p>
                        </div>
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.user?.email||'-'}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)' }}>{item.user?.phone||'-'}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', textTransform:'capitalize' }}>{item.tipe||'-'}</td>
                      <td style={{ padding:'12px 16px' }}>
                        <span style={{ background:'rgba(16,185,129,0.15)', color:'#10b981', border:'1px solid rgba(16,185,129,0.3)', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>
                          {item.status||'Aktif'}
                        </span>
                      </td>
                      <td style={{ padding:'12px 16px' }}>
                        <button onClick={() => setDetail(item)} style={{ display:'inline-flex', alignItems:'center', gap:'4px', padding:'5px 12px', background:'rgba(124,58,237,0.1)', border:'1px solid rgba(124,58,237,0.2)', borderRadius:'8px', color:'var(--purple-light)', fontSize:'12px', cursor:'pointer' }}>
                          <Eye size={12}/>Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={klienPg.page} totalPages={klienPg.totalPages} total={klienPg.total} onPageChange={klienPg.setPage} label="klien" />
              {klien.length === 0 && <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Belum ada data klien</div>}
            </div>
          )}
        </div>
      )}

      {/* TAB PASIEN */}
      {activeTab === 'pasien' && (
        <div className="space-y-3">
          {pasienList.length === 0 ? (
            <div style={{...cardStyle, textAlign:'center', padding:'40px', color:'var(--text3)'}}>Belum ada data klien</div>
          ) : pasienList.map((item: any) => {
            const isExpanded = expandedKlien === item.id;
            const pasiens = pasienDetail[item.id] || [];
            return (
              <div key={item.id} style={cardStyle}>
                {/* Header klien */}
                <div style={{ padding:'14px 16px', display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer' }}
                  onClick={async () => {
                    if (isExpanded) { setExpandedKlien(null); return; }
                    setExpandedKlien(item.id);
                    if (!pasienDetail[item.id]) {
                      setLoadingPasien(item.id);
                      try {
                        const r: any = await apiClient.get('/internal/cc/klien/' + item.id);
                        const p = r.data?.data?.pasien || r.data?.data?.pasiens || [];
                        setPasienDetail(prev => ({...prev, [item.id]: p}));
                      } catch {}
                      setLoadingPasien(null);
                    }
                  }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
                    <div style={{ width:'36px', height:'36px', borderRadius:'10px', background:'rgba(236,72,153,0.15)', display:'flex', alignItems:'center', justifyContent:'center', color:'#ec4899', fontWeight:700, fontSize:'14px' }}>
                      {(item.nama_lengkap||item.user?.name||'K')[0].toUpperCase()}
                    </div>
                    <div>
                      <p style={{ fontWeight:700, fontSize:'14px', color:'var(--text)' }}>{item.nama_lengkap||item.user?.name||'-'}</p>
                      <p style={{ color:'var(--text3)', fontSize:'11px', textTransform:'capitalize' }}>{item.tipe||'individu'} · {item.total_pasien||0} pasien</p>
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                    <button onClick={e => { e.stopPropagation(); setFormPasien(p => ({...p, klien_id: item.id})); setShowFormPasien(true); }}
                      style={{ display:'flex', alignItems:'center', gap:'4px', padding:'5px 10px', background:'rgba(236,72,153,0.1)', border:'1px solid rgba(236,72,153,0.2)', borderRadius:'8px', color:'#ec4899', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                      <Plus size={11}/>Tambah
                    </button>
                    <span style={{ color:'var(--text3)', fontSize:'18px', lineHeight:1 }}>{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* Daftar pasien */}
                {isExpanded && (
                  <div style={{ borderTop:'1px solid var(--border)' }}>
                    {loadingPasien === item.id ? (
                      <div style={{ padding:'16px', textAlign:'center', color:'var(--text3)', fontSize:'13px' }}>Memuat pasien...</div>
                    ) : pasiens.length === 0 ? (
                      <div style={{ padding:'16px', textAlign:'center', color:'var(--text3)', fontSize:'13px' }}>Belum ada pasien terdaftar</div>
                    ) : pasiens.map((p: any, i: number) => (
                      <div key={p.id||i} style={{ display:'flex', alignItems:'center', gap:'12px', padding:'10px 16px', borderBottom: i < pasiens.length-1 ? '1px solid var(--border)' : 'none', background:'rgba(236,72,153,0.03)' }}>
                        <div style={{ width:'30px', height:'30px', borderRadius:'8px', background:'rgba(236,72,153,0.1)', display:'flex', alignItems:'center', justifyContent:'center', color:'#ec4899', fontSize:'12px', fontWeight:700, flexShrink:0 }}>
                          {(p.nama_lengkap||'P')[0].toUpperCase()}
                        </div>
                        <div style={{ flex:1 }}>
                          <p style={{ fontWeight:600, fontSize:'13px', color:'var(--text)' }}>{p.nama_lengkap||'-'}</p>
                          <p style={{ color:'var(--text3)', fontSize:'11px' }}>
                            {p.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                            {p.tanggal_lahir ? ' · ' + (new Date().getFullYear() - new Date(p.tanggal_lahir).getFullYear()) + ' tahun' : ''}
                            {p.golongan_darah ? ' · Gol. ' + p.golongan_darah : ''}
                          </p>
                        </div>
                        <div style={{ textAlign:'right' }}>
                          {p.riwayat_penyakit && <p style={{ color:'var(--text3)', fontSize:'11px', maxWidth:'120px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.riwayat_penyakit}</p>}
                          {p.alergi && <p style={{ color:'#f59e0b', fontSize:'10px' }}>⚠️ {p.alergi}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB FEEDBACK */}
      {activeTab === 'feedback' && (
        <div style={cardStyle}>
          {feedbackList.length === 0 ? (
            <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>
              <MessageSquare size={36} style={{ opacity:0.3, margin:'0 auto 10px' }}/>
              <p>Belum ada feedback</p>
            </div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'400px' }}>
                <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                  {['Klien','Rating','Tipe','Catatan'].map(h => (
                    <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {feedbackList.map((item: any, i: number) => (
                    <tr key={i} style={{ borderBottom:'1px solid var(--border)' }}>
                      <td style={{ padding:'12px 16px', fontWeight:600, fontSize:'13px', color:'var(--text)' }}>{item.klien?.nama_lengkap||'-'}</td>
                      <td style={{ padding:'12px 16px' }}>
                        <div style={{ display:'flex', gap:'2px' }}>
                          {[1,2,3,4,5].map(s => <span key={s} style={{ color: s<=(item.rating_average||item.rating_kualitas||item.rating||0)?'#f59e0b':'var(--border)', fontSize:'14px' }}>★</span>)}
                        </div>
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', textTransform:'capitalize' }}>{item.tipe||item.tipe_feedback||'layanan'}</td>
                      <td style={{ padding:'12px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'200px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.komentar||item.catatan||'-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB REPORT */}
      {activeTab === 'report' && (
        <div className="space-y-3">
          {loadingReport ? (
            <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Memuat report...</div>
          ) : report ? (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px,1fr))', gap:'12px' }}>
                {[
                  { label:'Total Klien', value: klien.length, color:'#ec4899' },
                  { label:'Handling', value: report.handling?.total||0, color:'#3b82f6' },
                  { label:'Deal', value: report.deal?.total||0, color:'#10b981' },
                  { label:'Loss', value: report.loss?.total||0, color:'#ef4444' },
                ].map(card => (
                  <div key={card.label} style={{ background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'16px', padding:'16px' }}>
                    <p style={{ color:'var(--text3)', fontSize:'12px', marginBottom:'6px' }}>{card.label}</p>
                    <p style={{ fontWeight:700, fontSize:'28px', color: card.color }}>{card.value}</p>
                  </div>
                ))}
              </div>
              <div style={{ background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'16px', padding:'16px' }}>
                <p style={{ fontWeight:700, fontSize:'14px', color:'var(--text)', marginBottom:'12px' }}>Konversi Rate</p>
                {[
                  { label:'Deal Rate', value: klien.length > 0 ? Math.round(((report.deal?.total||0)/klien.length)*100) : 0, color:'#10b981' },
                  { label:'Loss Rate', value: klien.length > 0 ? Math.round(((report.loss?.total||0)/klien.length)*100) : 0, color:'#ef4444' },
                ].map(item => (
                  <div key={item.label} style={{ marginBottom:'10px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'4px' }}>
                      <span style={{ fontSize:'12px', color:'var(--text2)', fontWeight:500 }}>{item.label}</span>
                      <span style={{ fontSize:'12px', color:'var(--text3)' }}>{item.value}%</span>
                    </div>
                    <div style={{ height:'6px', background:'var(--border)', borderRadius:'3px', overflow:'hidden' }}>
                      <div style={{ height:'100%', width: item.value+'%', background: item.color, borderRadius:'3px', transition:'width 0.5s' }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>Gagal memuat report</div>
          )}
        </div>
      )}

      {/* Modal Kredensial Klien */}
      {kredensial && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', zIndex:200, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--card)', borderRadius:'20px', padding:'28px', width:'100%', maxWidth:'380px' }}>
            <div style={{ textAlign:'center', marginBottom:'20px' }}>
              <div style={{ width:'56px', height:'56px', borderRadius:'16px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px' }}>
                <Check size={28} color="white"/>
              </div>
              <h3 style={{ fontWeight:700, fontSize:'17px', color:'var(--text)' }}>Klien Berhasil Didaftarkan!</h3>
            </div>
            <div style={{ background:'rgba(236,72,153,0.08)', border:'1px solid rgba(236,72,153,0.2)', borderRadius:'14px', padding:'16px', marginBottom:'16px' }}>
              {[{label:'Nama', value: kredensial.name},{label:'Email', value: kredensial.email},{label:'Password', value: kredensial.password}].map(item => (
                <div key={item.label} style={{ marginBottom:'10px' }}>
                  <p style={{ color:'var(--text3)', fontSize:'11px' }}>{item.label}</p>
                  <p style={{ color: item.label==='Password'?'#ec4899':'var(--text)', fontSize:'14px', fontWeight:700 }}>{item.value}</p>
                </div>
              ))}
            </div>
            <div style={{ background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'10px', padding:'10px 12px', marginBottom:'16px' }}>
              <p style={{ color:'#f59e0b', fontSize:'12px' }}>⚠️ Catat dan bagikan ke klien. Password tidak bisa dilihat lagi.</p>
            </div>
            <button onClick={() => setKredensial(null)} style={{ width:'100%', padding:'12px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'14px', cursor:'pointer' }}>
              Sudah Dicatat, Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Assign Mitra */}
      {showAssign && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'400px', padding:'24px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Assign Mitra ke Order #{assignOrderId}</h2>
              <button onClick={() => setShowAssign(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleAssignMitra} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Pilih Mitra *</label>
                <select required value={assignMitraId} onChange={e => setAssignMitraId(e.target.value)} style={inp}>
                  <option value="">-- Pilih Mitra --</option>
                  {mitraList.map((m: any) => (
                    <option key={m.id} value={m.id}>{m.user?.name} ({m.status})</option>
                  ))}
                </select>
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => setShowAssign(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingAssign} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #3b82f6, #2563eb)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingAssign ? 'Menyimpan...' : 'Assign Mitra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Tambah Leads */}
      {showFormLead && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'560px', padding:'24px', margin:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Tambah Leads Baru</h2>
              <button onClick={() => setShowFormLead(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleCreateLead} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>Referensi</p>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Referensi</label>
                <select value={formLead.referensi_tipe} onChange={e => setFormLead(f => ({ ...f, referensi_tipe: e.target.value, referensi_sub:'', referensi_klien_id:'', referensi_mitra_id:'', nama_referensi:'', kontak_referensi:'' }))} style={inp}>
                  <option value="">-- Pilih --</option>
                  {REFERENSI_TIPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              {REFERENSI_SUB_OPTIONS[formLead.referensi_tipe] && (
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Sub Referensi</label>
                  <select value={formLead.referensi_sub} onChange={e => setFormLead(f => ({ ...f, referensi_sub: e.target.value }))} style={inp}>
                    <option value="">-- Pilih --</option>
                    {REFERENSI_SUB_OPTIONS[formLead.referensi_tipe].map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              )}
              {(formLead.referensi_tipe === 'Keluarga' || formLead.referensi_tipe === 'Teman') && (
                <div style={{ position:'relative' }}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Klien Referensi (jika sudah terdaftar)</label>
                  {selectedReferensiKlien ? (
                    <div style={{ ...inp, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                      <span style={{ color:'var(--text)', fontWeight:600 }}>{selectedReferensiKlien.nama_lengkap || selectedReferensiKlien.user?.name}</span>
                      <button type="button" onClick={() => setFormLead((f: any) => ({ ...f, referensi_klien_id:'' }))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', display:'flex' }}><X size={14}/></button>
                    </div>
                  ) : (
                    <>
                      <input value={referensiSearch} onChange={e => { setReferensiSearch(e.target.value); setShowReferensiResults(true); }} onFocus={() => setShowReferensiResults(true)} onBlur={() => setTimeout(() => setShowReferensiResults(false), 150)} style={inp} placeholder="Ketik nama klien referensi..." />
                      {showReferensiResults && referensiSearch.trim().length >= 2 && (
                        <div style={{ position:'absolute', zIndex:20, top:'100%', left:0, right:0, marginTop:'4px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'12px', maxHeight:'200px', overflowY:'auto', boxShadow:'0 8px 24px rgba(0,0,0,0.25)' }}>
                          {referensiSearchResults.length === 0 ? (
                            <div style={{ padding:'12px', fontSize:'12px', color:'var(--text3)' }}>Klien tidak ditemukan</div>
                          ) : referensiSearchResults.map((k: any) => (
                            <div key={k.id} onMouseDown={() => { setFormLead((f: any) => ({ ...f, referensi_klien_id: k.id, nama_referensi: k.nama_lengkap || k.user?.name || '' })); setReferensiSearch(''); setShowReferensiResults(false); }} style={{ padding:'10px 12px', fontSize:'13px', color:'var(--text)', cursor:'pointer', borderBottom:'1px solid var(--border)' }}>
                              <div style={{ fontWeight:600 }}>{k.nama_lengkap || k.user?.name || '-'}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  <p style={{ color:'var(--text3)', fontSize:'11px', marginTop:'6px' }}>Atau isi manual jika belum terdaftar:</p>
                  <input value={formLead.nama_referensi} onChange={e => setFormLead((f: any) => ({ ...f, nama_referensi: e.target.value }))} style={{...inp, marginTop:'6px'}} placeholder="Nama referensi" />
                </div>
              )}
              {formLead.referensi_tipe === 'Mitra' && (
                <div style={{ position:'relative' }}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Mitra Referensi</label>
                  {selectedMitraReferensi ? (
                    <div style={{ ...inp, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                      <span style={{ color:'var(--text)', fontWeight:600 }}>{selectedMitraReferensi.user?.name}</span>
                      <button type="button" onClick={() => setFormLead((f: any) => ({ ...f, referensi_mitra_id:'' }))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', display:'flex' }}><X size={14}/></button>
                    </div>
                  ) : (
                    <>
                      <input value={mitraReferensiSearch} onChange={e => { setMitraReferensiSearch(e.target.value); setShowMitraReferensiResults(true); }} onFocus={() => setShowMitraReferensiResults(true)} onBlur={() => setTimeout(() => setShowMitraReferensiResults(false), 150)} style={inp} placeholder="Ketik nama mitra..." />
                      {showMitraReferensiResults && mitraReferensiSearch.trim().length >= 2 && (
                        <div style={{ position:'absolute', zIndex:20, top:'100%', left:0, right:0, marginTop:'4px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'12px', maxHeight:'200px', overflowY:'auto', boxShadow:'0 8px 24px rgba(0,0,0,0.25)' }}>
                          {mitraReferensiSearchResults.length === 0 ? (
                            <div style={{ padding:'12px', fontSize:'12px', color:'var(--text3)' }}>Mitra tidak ditemukan</div>
                          ) : mitraReferensiSearchResults.map((m: any) => (
                            <div key={m.id} onMouseDown={() => { setFormLead((f: any) => ({ ...f, referensi_mitra_id: m.id })); setMitraReferensiSearch(''); setShowMitraReferensiResults(false); }} style={{ padding:'10px 12px', fontSize:'13px', color:'var(--text)', cursor:'pointer', borderBottom:'1px solid var(--border)' }}>
                              <div style={{ fontWeight:600 }}>{m.user?.name || '-'}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
              {(formLead.referensi_tipe === 'Institusi B2B') && (
                <input value={formLead.nama_referensi} onChange={e => setFormLead((f: any) => ({ ...f, nama_referensi: e.target.value }))} style={inp} placeholder="Nama institusi (jika Lainnya)" />
              )}

              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', marginTop:'8px' }}>Data Cust/PJ (Penanggung Jawab)</p>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Nama Cust/PJ *</label>
                <input required value={formLead.nama_leads} onChange={e => setFormLead((f: any) => ({ ...f, nama_leads: e.target.value }))} style={inp} placeholder="Nama penanggung jawab" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>No. WA Cust/PJ *</label>
                  <input required value={formLead.kontak} onChange={e => setFormLead((f: any) => ({ ...f, kontak: e.target.value }))} style={inp} placeholder="0812xxxxxxx" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>No. Rumah</label>
                  <input value={formLead.no_rumah} onChange={e => setFormLead((f: any) => ({ ...f, no_rumah: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Hubungan dengan Pasien</label>
                <input value={formLead.hubungan_dengan_pasien} onChange={e => setFormLead((f: any) => ({ ...f, hubungan_dengan_pasien: e.target.value }))} style={inp} placeholder="Cth: Anak, Suami, Istri" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alamat Cust/PJ</label>
                <textarea value={formLead.alamat_cust_pj} onChange={e => setFormLead((f: any) => ({ ...f, alamat_cust_pj: e.target.value }))} style={{...inp, minHeight:'50px', resize:'vertical'}} placeholder="Opsional" />
              </div>

              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', marginTop:'8px' }}>Data Klien (Pasien)</p>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Nama Klien</label>
                <input value={formLead.nama_pasien} onChange={e => setFormLead((f: any) => ({ ...f, nama_pasien: e.target.value }))} style={inp} placeholder="Opsional, bila berbeda dari Cust/PJ" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tgl Lahir</label>
                  <input type="date" value={formLead.tanggal_lahir_klien} onChange={e => setFormLead((f: any) => ({ ...f, tanggal_lahir_klien: e.target.value }))} style={inp} />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Usia</label>
                  <input readOnly value={calcUsiaFromDob(formLead.tanggal_lahir_klien) != null ? calcUsiaFromDob(formLead.tanggal_lahir_klien) + ' tahun' : ''} placeholder="-- isi Tgl Lahir --" style={{ ...inp, opacity:0.7 }} />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Jenis Kelamin</label>
                  <select value={formLead.jenis_kelamin_klien} onChange={e => setFormLead((f: any) => ({ ...f, jenis_kelamin_klien: e.target.value }))} style={inp}>
                    <option value="">-- Pilih --</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tinggi Badan</label>
                  <input value={formLead.tinggi_badan} onChange={e => setFormLead((f: any) => ({ ...f, tinggi_badan: e.target.value }))} style={inp} placeholder="cm" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Berat Badan</label>
                  <input value={formLead.berat_badan} onChange={e => setFormLead((f: any) => ({ ...f, berat_badan: e.target.value }))} style={inp} placeholder="kg" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Agama</label>
                  <select value={formLead.agama_klien} onChange={e => setFormLead((f: any) => ({ ...f, agama_klien: e.target.value }))} style={inp}>
                    <option value="">-- Pilih --</option>
                    {AGAMA_KLIEN.map(a => <option key={a}>{a}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alamat Klien</label>
                <textarea value={formLead.alamat_klien} onChange={e => setFormLead((f: any) => ({ ...f, alamat_klien: e.target.value }))} style={{...inp, minHeight:'50px', resize:'vertical'}} placeholder="Opsional" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alamat Klien 2 (opsional)</label>
                <textarea value={formLead.alamat_klien_2} onChange={e => setFormLead((f: any) => ({ ...f, alamat_klien_2: e.target.value }))} style={{...inp, minHeight:'40px', resize:'vertical'}} placeholder="Opsional" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Diagnosis Awal</label>
                  <input value={formLead.diagnosis_awal} onChange={e => setFormLead((f: any) => ({ ...f, diagnosis_awal: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alat Pendukung</label>
                  <input value={formLead.alat_pendukung} onChange={e => setFormLead((f: any) => ({ ...f, alat_pendukung: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Deskripsi Diagnosa</label>
                <textarea value={formLead.deskripsi_diagnosa} onChange={e => setFormLead((f: any) => ({ ...f, deskripsi_diagnosa: e.target.value }))} style={{...inp, minHeight:'50px', resize:'vertical'}} placeholder="Opsional" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alat Medis (maks 5)</label>
                <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                  {[0,1,2,3,4].map(i => (
                    <input key={i} value={formLead.alat_medis[i] || ''} onChange={e => setFormLead((f: any) => { const arr = [...f.alat_medis]; arr[i] = e.target.value; return { ...f, alat_medis: arr }; })} style={inp} placeholder={`Alat Medis ${i+1} (opsional)`} />
                  ))}
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Catatan</label>
                <textarea value={formLead.catatan} onChange={e => setFormLead((f: any) => ({ ...f, catatan: e.target.value }))} style={{...inp, minHeight:'60px', resize:'vertical'}} placeholder="Opsional" />
              </div>

              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => setShowFormLead(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingLead} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingLead ? 'Menyimpan...' : 'Simpan Leads'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Deal */}
      {dealTarget && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'520px', padding:'24px', margin:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Tandai Deal — {dealTarget.nama_leads}</h2>
              <button onClick={() => { setDealTarget(null); setDealMitraId(''); setDealMitraTipeFilter(''); setDealMitraSearch(''); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleMarkDeal} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Filter Tipe Pekerjaan</label>
                <select value={dealMitraTipeFilter} onChange={e => setDealMitraTipeFilter(e.target.value)} style={inp}>
                  <option value="">-- Semua Tipe Pekerjaan --</option>
                  {TIPE_PEKERJAAN_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Assign Mitra (opsional)</label>
                <div style={{ position:'relative', marginBottom:'6px' }}>
                  <Search size={14} style={{ position:'absolute', left:'11px', top:'50%', transform:'translateY(-50%)', color:'var(--text3)' }} />
                  <input value={dealMitraSearch} onChange={e => setDealMitraSearch(e.target.value)} placeholder="Cari nama / NIM / no HP mitra..." style={{ ...inp, paddingLeft:'32px' }} />
                </div>
                <select value={dealMitraId} onChange={e => {
                  const m = mitraList.find((x: any) => String(x.id) === e.target.value);
                  setDealMitraId(e.target.value);
                  setDealForm(f => ({ ...f, mitra_nim: m?.nomor_induk || '' }));
                }} style={inp}>
                  <option value="">-- Belum Assign --</option>
                  {mitraList.filter((m: any) => {
                    if (String(m.id) === String(dealMitraId)) return true;
                    if (dealMitraTipeFilter && m.tipe_pekerjaan !== dealMitraTipeFilter) return false;
                    const q = dealMitraSearch.trim().toLowerCase();
                    return !q || [m.user?.name, m.nama_lengkap, m.nomor_induk, m.user?.phone].some((v: any) => String(v || '').toLowerCase().includes(q));
                  }).map((m: any) => (
                    <option key={m.id} value={m.id}>{m.user?.name || m.nama_lengkap}{m.nomor_induk ? ` · ${m.nomor_induk}` : ''} ({m.status})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tanggal Mulai Kerja *</label>
                <input type="date" required value={dealForm.tanggal_mulai} onChange={e => setDealForm(f => ({ ...f, tanggal_mulai: e.target.value }))} style={inp} />
                <p style={{ color:'var(--text3)', fontSize:'11px', marginTop:'4px' }}>Hari pertama mitra bekerja di klien (dasar hitungan gaji). Ubah kalau mitra sudah jalan sebelum Deal diinput.</p>
              </div>

              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', marginTop:'4px' }}>Negosiasi Jasa</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Jasa Diminta</label>
                  <select value={dealForm.jasa_diminta} onChange={e => setDealForm(f => ({ ...f, jasa_diminta: e.target.value }))} style={inp}>
                    <option value="">-- Opsional --</option>
                    {cmsLayananList.map((l: any) => <option key={l.id} value={l.nama}>{l.nama}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Jasa Disarankan</label>
                  <select value={dealForm.jasa_disarankan} onChange={e => setDealForm(f => ({ ...f, jasa_disarankan: e.target.value }))} style={inp}>
                    <option value="">-- Opsional --</option>
                    {cmsLayananList.map((l: any) => <option key={l.id} value={l.nama}>{l.nama}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Jasa Disetujui — Jenis Layanan</label>
                  <select value={dealForm.cms_layanan_id} onChange={e => {
                    const val = e.target.value;
                    const l = cmsLayananList.find((x: any) => String(x.id) === String(val));
                    setDealForm(f => isiTierDariGaji({ ...f, cms_layanan_id: val, tier_nama: '', jasa_disetujui: l?.nama || '' }));
                  }} style={inp}>
                    <option value="">-- Pilih Jenis Layanan --</option>
                    {cmsLayananList.map((l: any) => <option key={l.id} value={l.id}>{l.nama}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Jasa Disetujui — Tier</label>
                  <select value={dealForm.tier_nama} onChange={e => {
                    const val = e.target.value;
                    const l = cmsLayananList.find((x: any) => String(x.id) === String(dealForm.cms_layanan_id));
                    setDealForm(f => ({ ...f, tier_nama: val, jasa_disetujui: val ? `${l?.nama||''} - ${val}` : (l?.nama || '') }));
                  }} style={inp} disabled={!dealForm.cms_layanan_id || getTiersFor(dealForm.cms_layanan_id).length === 0}>
                    <option value="">-- Tanpa Tier --</option>
                    {getTiersFor(dealForm.cms_layanan_id).map((t: any, i: number) => { const val = t.frekuensi ? `${t.nama} - ${t.frekuensi}` : t.nama; return <option key={i} value={val}>{val}</option>; })}
                  </select>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Pembantu</label>
                  <input value={dealForm.pembantu} onChange={e => setDealForm(f => ({ ...f, pembantu: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Cara Mencuci Baju</label>
                  <input value={dealForm.cara_mencuci_baju} onChange={e => setDealForm(f => ({ ...f, cara_mencuci_baju: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
              </div>

              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', marginTop:'4px' }}>Data Mitra (Finansial)</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>NIM Mitra</label>
                  {(() => { const auto = !!(dealMitraId && mitraList.find((x: any) => String(x.id) === String(dealMitraId))?.nomor_induk); return (
                    <input value={dealForm.mitra_nim} readOnly={auto} onChange={e => setDealForm(f => ({ ...f, mitra_nim: e.target.value }))}
                      style={{ ...inp, ...(auto ? { opacity:0.75, cursor:'not-allowed' } : {}) }}
                      placeholder={dealMitraId ? 'Mitra belum punya NIM, isi manual' : 'Otomatis setelah pilih mitra'} />); })()}
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Biaya Admin</label>
                  <input value={dealForm.biaya_admin} onChange={e => setDealForm(f => ({ ...f, biaya_admin: e.target.value }))} style={inp} placeholder="Rp" />
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Honor Mitra <span style={{fontWeight:400, color:'var(--text3)'}}>(Gaji)</span></label>
                  <input value={dealForm.honor_mitra} onChange={e => setDealForm(f => isiTierDariGaji({ ...f, honor_mitra: e.target.value }))} style={inp} placeholder="Rp" />
                  {dealForm.tier_nama && <p style={{ fontSize:'11px', color:'var(--text3)', marginTop:'4px' }}>Tier: {dealForm.tier_nama}</p>}
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Manajemen Fee</label>
                  <input value={dealForm.management_fee} onChange={e => setDealForm(f => ({ ...f, management_fee: e.target.value }))} style={inp} placeholder="Rp" />
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Uang Cuti Mitra <span style={{fontWeight:400, color:'var(--text3)'}}>(default 250rb x 2 hari)</span></label>
                <input value={dealForm.uang_cuti_mitra} onChange={e => setDealForm(f => ({ ...f, uang_cuti_mitra: e.target.value }))} style={inp} placeholder="Rp" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Rekom Fee <span style={{fontWeight:400, color:'var(--text3)'}}>(opsional, kalau Deal ini ada referensi mitra/klien)</span></label>
                <input value={dealForm.rekom_fee} onChange={e => setDealForm(f => ({ ...f, rekom_fee: e.target.value }))} style={inp} placeholder="Rp" />
              </div>

              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', marginTop:'4px' }}>Kondisi Klinis Klien</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Kesadaran</label>
                  <input value={dealForm.kesadaran} onChange={e => setDealForm(f => ({ ...f, kesadaran: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Komunikasi</label>
                  <input value={dealForm.komunikasi} onChange={e => setDealForm(f => ({ ...f, komunikasi: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Kelemahan</label>
                  <input value={dealForm.kelemahan} onChange={e => setDealForm(f => ({ ...f, kelemahan: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Mobilisasi</label>
                  <input value={dealForm.mobilisasi} onChange={e => setDealForm(f => ({ ...f, mobilisasi: e.target.value }))} style={inp} placeholder="Opsional" />
                </div>
              </div>

              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setDealTarget(null); setDealMitraId(''); setDealMitraSearch(''); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingDeal} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #10b981, #059669)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingDeal ? 'Menyimpan...' : 'Tandai Deal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Batal (Loss) */}
      {batalTarget && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'400px', padding:'24px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Tandai Batal — {batalTarget.nama_leads}</h2>
              <button onClick={() => { setBatalTarget(null); setAlasanBatal(''); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleMarkBatal} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alasan Batal *</label>
                <textarea required value={alasanBatal} onChange={e => setAlasanBatal(e.target.value)} style={{...inp, minHeight:'80px', resize:'vertical'}} placeholder="Jelaskan alasan leads batal/loss" />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setBatalTarget(null); setAlasanBatal(''); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingBatal} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #ef4444, #b91c1c)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingBatal ? 'Menyimpan...' : 'Tandai Batal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Gantung (on-hold) */}
      {gantungTarget && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'400px', padding:'24px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Tandai Gantung — {gantungTarget.nama_leads}</h2>
              <button onClick={() => { setGantungTarget(null); setAlasanGantung(''); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleMarkGantung} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alasan Gantung</label>
                <textarea value={alasanGantung} onChange={e => setAlasanGantung(e.target.value)} style={{...inp, minHeight:'80px', resize:'vertical'}} placeholder="Opsional, jelaskan alasan leads digantung/on-hold" />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setGantungTarget(null); setAlasanGantung(''); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingGantung} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #6b7280, #4b5563)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingGantung ? 'Menyimpan...' : 'Tandai Gantung'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Log Exchange */}
      {exchangeTarget && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'420px', padding:'24px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Exchange Mitra — {exchangeTarget.nama_leads}</h2>
              <button onClick={() => { setExchangeTarget(null); setExchangeMitraId(''); setExchangeAlasan(''); setExchangeHonorBaru(''); setExchangeUangCutiBaru(''); setExchangeBiayaTransport(''); setExchangeTanggal(''); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <p style={{ color:'var(--text3)', fontSize:'12px', marginBottom:'14px' }}>
              Mitra saat ini: <strong style={{color:'var(--text2)'}}>{exchangeTarget.mitra?.user?.name || 'Belum assign'}</strong>
            </p>
            <form onSubmit={handleLogExchange} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Mitra Baru *</label>
                <select required value={exchangeMitraId} onChange={e => setExchangeMitraId(e.target.value)} style={inp}>
                  <option value="">-- Pilih Mitra Baru --</option>
                  {mitraList.map((m: any) => (
                    <option key={m.id} value={m.id}>{m.user?.name} ({m.status})</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Alasan Exchange *</label>
                <textarea required value={exchangeAlasan} onChange={e => setExchangeAlasan(e.target.value)} style={{...inp, minHeight:'80px', resize:'vertical'}} placeholder="Jelaskan alasan penggantian mitra" />
              </div>
              <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>Penyesuaian Biaya (opsional, utk Adendum)</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Biaya Jasa Baru</label>
                  <input type="number" min="0" value={exchangeHonorBaru} onChange={e => setExchangeHonorBaru(e.target.value)} style={inp} placeholder={'Default: '+(exchangeTarget.honor_mitra||'0')} />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Uang Cuti Baru</label>
                  <input type="number" min="0" value={exchangeUangCutiBaru} onChange={e => setExchangeUangCutiBaru(e.target.value)} style={inp} placeholder={'Default: '+(exchangeTarget.uang_cuti_mitra||'0')} />
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Biaya Transportasi Mitra Pengganti</label>
                <input type="number" min="0" value={exchangeBiayaTransport} onChange={e => setExchangeBiayaTransport(e.target.value)} style={inp} placeholder="0" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tanggal Exchange <span style={{ color:'var(--text3)', fontWeight:400 }}>(isi tgl mitra benar-benar diganti kalau telat input)</span></label>
                <input type="date" required max={hariIni()} value={exchangeTanggal || hariIni()} onChange={e => setExchangeTanggal(e.target.value)} style={inp} />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setExchangeTarget(null); setExchangeMitraId(''); setExchangeAlasan(''); setExchangeHonorBaru(''); setExchangeUangCutiBaru(''); setExchangeBiayaTransport(''); setExchangeTanggal(''); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingExchange} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #8b5cf6, #7c3aed)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingExchange ? 'Menyimpan...' : 'Catat Exchange'}
                </button>
                <button type="button" onClick={() => handleTambahOrderBaru(exchangeTarget)} disabled={creatingNewOrderId === exchangeTarget.id} style={{ flex:1, padding:'10px', background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'12px', color:'#10b981', fontWeight:700, fontSize:'13px', cursor: creatingNewOrderId === exchangeTarget.id ? 'not-allowed' : 'pointer', opacity: creatingNewOrderId === exchangeTarget.id ? 0.6 : 1 }}>
                  {creatingNewOrderId === exchangeTarget.id ? '...' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Leads / Deal / Exchange */}
      {leadDetail && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'480px', padding:'24px', maxHeight:'85vh', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'16px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>
                {leadDetail.type === 'exchange' ? 'Detail Exchange' : 'Detail Leads'}
              </h2>
              <button onClick={() => setLeadDetail(null)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>

            {leadDetail.type === 'lead' ? (() => {
              const item = leadDetail.item;
              const s = getLeadStatusDisplay(item);
              const relatedExchanges = exchangeList.filter((e: any) => String(e.lead_id ?? e.lead?.id) === String(item.id));
              return (
                <div>
                  <div style={{ background:'linear-gradient(135deg, #ec4899, #8b5cf6)', borderRadius:'14px', padding:'14px', marginBottom:'16px' }}>
                    <p style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px' }}>Nomor Leads</p>
                    <p style={{ color:'white', fontWeight:700, fontSize:'16px' }}>{item.nomor || '#'+item.id}</p>
                    <span style={{ display:'inline-block', marginTop:'8px', background:'rgba(255,255,255,0.2)', color:'white', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>{s.label}</span>
                  </div>

                  {/* Aksi status - dipindah ke dalam popup, gantikan kolom Aksi di tabel */}
                  {(item.status === 0 || item.status === 3) && (
                    <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginBottom:'16px' }}>
                      <button onClick={() => { setLeadDetail(null); setDealTarget(item); }} style={{ flex:1, padding:'8px 12px', background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'10px', color:'#10b981', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                        Tandai Deal
                      </button>
                      {item.status === 0 && (
                        <button onClick={() => { setLeadDetail(null); setGantungTarget(item); }} style={{ flex:1, padding:'8px 12px', background:'rgba(107,114,128,0.1)', border:'1px solid rgba(107,114,128,0.2)', borderRadius:'10px', color:'#6b7280', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                          Tandai Gantung
                        </button>
                      )}
                      <button onClick={() => { setLeadDetail(null); setBatalTarget(item); }} style={{ flex:1, padding:'8px 12px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'10px', color:'#ef4444', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                        Tandai Batal
                      </button>
                    </div>
                  )}
                  {item.status === 1 && (
                    <div style={{ marginBottom:'16px', display:'flex', flexDirection:'column', gap:'8px' }}>
                      <div style={{ display:'flex', gap:'8px' }}>
                        <button onClick={() => { setLeadDetail(null); setExchangeTarget(item); }} style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(139,92,246,0.1)', border:'1px solid rgba(139,92,246,0.2)', borderRadius:'10px', color:'#8b5cf6', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                          <Repeat size={13}/>Log Exchange
                        </button>
                        <button onClick={() => handleStopLead(item)} disabled={stoppingId === item.id} style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(100,116,139,0.1)', border:'1px solid rgba(100,116,139,0.2)', borderRadius:'10px', color:'#64748b', fontSize:'12px', fontWeight:600, cursor: stoppingId === item.id ? 'not-allowed' : 'pointer', opacity: stoppingId === item.id ? 0.6 : 1 }}>
                          <XCircle size={13}/>{stoppingId === item.id ? '...' : 'STOP'}
                        </button>
                      </div>

                      <div style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                        <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>Tanggal Mulai Kerja</p>
                        <p style={{ fontSize:'11px', color:'var(--text3)' }}>Hari pertama mitra bekerja di klien (dasar hitungan gaji). Ubah kalau mitra sudah jalan sebelum Deal diinput.</p>
                        <input type="date" value={koreksiTglMulai} onChange={e => setKoreksiTglMulai(e.target.value)} style={{ ...inp, fontSize:'12px' }} />
                        <button onClick={() => handleSaveTglMulai(item)} disabled={savingKoreksiLayanan || !koreksiTglMulai}
                          style={{ width:'100%', padding:'8px 12px', background:'rgba(236,72,153,0.1)', border:'1px solid rgba(236,72,153,0.2)', borderRadius:'10px', color:'#ec4899', fontSize:'12px', fontWeight:600, cursor: (savingKoreksiLayanan || !koreksiTglMulai) ? 'not-allowed' : 'pointer', opacity: (savingKoreksiLayanan || !koreksiTglMulai) ? 0.6 : 1 }}>
                          {savingKoreksiLayanan ? 'Menyimpan...' : 'Simpan Tanggal Mulai'}
                        </button>
                      </div>

                      <div style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                        <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>Koreksi Jenis Layanan / Tier</p>
                        <p style={{ fontSize:'11px', color:'var(--text3)' }}>Kalau angka Deal di tabel Layanan gak sesuai, cek/betulkan Jenis Layanan &amp; Tier leads ini di sini.</p>
                        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px' }}>
                          <select value={koreksiLayananId} onChange={e => { setKoreksiLayananId(e.target.value); setKoreksiTierNama(''); }} style={{ ...inp, fontSize:'12px' }}>
                            <option value="">-- Pilih Jenis Layanan --</option>
                            {cmsLayananList.map((l: any) => <option key={l.id} value={l.id}>{l.nama}</option>)}
                          </select>
                          <select value={koreksiTierNama} onChange={e => setKoreksiTierNama(e.target.value)} style={{ ...inp, fontSize:'12px' }} disabled={!koreksiLayananId || getTiersFor(koreksiLayananId).length === 0}>
                            <option value="">-- Tanpa Tier --</option>
                            {getTiersFor(koreksiLayananId).map((t: any, i: number) => { const val = t.frekuensi ? `${t.nama} - ${t.frekuensi}` : t.nama; return <option key={i} value={val}>{val}</option>; })}
                          </select>
                        </div>
                        <button onClick={() => handleSaveKoreksiLayanan(item)} disabled={savingKoreksiLayanan || !koreksiLayananId}
                          style={{ width:'100%', padding:'8px 12px', background:'rgba(236,72,153,0.1)', border:'1px solid rgba(236,72,153,0.2)', borderRadius:'10px', color:'#ec4899', fontSize:'12px', fontWeight:600, cursor: (savingKoreksiLayanan || !koreksiLayananId) ? 'not-allowed' : 'pointer', opacity: (savingKoreksiLayanan || !koreksiLayananId) ? 0.6 : 1 }}>
                          {savingKoreksiLayanan ? 'Menyimpan...' : 'Simpan Koreksi'}
                        </button>
                      </div>

                      <div style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                        <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>
                          Kontrak MGM-Klien ({(item.tier_nama||'').toLowerCase().includes('harian') ? '1.2 Harian' : '1.1 Bulanan'})
                          {item.nomor_kontrak_klien ? <span style={{ color:'var(--text3)', fontWeight:500 }}> — No. {item.nomor_kontrak_klien}</span> : null}
                        </p>
                        <div>
                          <label style={{ fontSize:'11px', color:'var(--text3)' }}>Biaya Transportasi (jika ada)</label>
                          <input type="number" min="0" value={kontrakBiayaTransport} onChange={e => setKontrakBiayaTransport(e.target.value)} placeholder="0"
                            style={{ width:'100%', padding:'8px 10px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'8px', color:'var(--text)', fontSize:'12px', marginTop:'4px' }} />
                        </div>
                        <div>
                          <label style={{ fontSize:'11px', color:'var(--text3)' }}>Catatan / Revisi Kesepakatan Pasal</label>
                          <textarea value={kontrakCatatan} onChange={e => setKontrakCatatan(e.target.value)} rows={3} placeholder="Opsional, jika ada penyesuaian pasal atas kesepakatan dengan Cust/PJ"
                            style={{ width:'100%', padding:'8px 10px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'8px', color:'var(--text)', fontSize:'12px', marginTop:'4px', resize:'vertical' }} />
                        </div>
                        <button onClick={() => handleSaveDownloadKontrak(item)} disabled={savingKontrak}
                          style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'10px', color:'#10b981', fontSize:'12px', fontWeight:600, cursor: savingKontrak ? 'not-allowed' : 'pointer', opacity: savingKontrak ? 0.6 : 1 }}>
                          <FileText size={13}/>{savingKontrak ? 'Memproses...' : 'Simpan & Download Kontrak'}
                        </button>
                      </div>

                      <div style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                        <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>Kontrak Mitra (Check Out)</p>
                        {!item.mitra ? (
                          <p style={{ fontSize:'11px', color:'var(--text3)' }}>Assign Mitra terlebih dahulu untuk generate Kontrak 2 & 3.</p>
                        ) : (
                          <>
                            <button onClick={() => handleDownloadKontrak2(item)} disabled={downloadingKontrak2}
                              style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'10px', color:'#3b82f6', fontSize:'12px', fontWeight:600, cursor: downloadingKontrak2 ? 'not-allowed' : 'pointer', opacity: downloadingKontrak2 ? 0.6 : 1 }}>
                              <FileText size={13}/>{downloadingKontrak2 ? 'Memproses...' : 'Download Kontrak 2 (MGM-Mitra)'}
                            </button>
                            <button onClick={() => handleDownloadKontrak3(item)} disabled={downloadingKontrak3}
                              style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'10px', color:'#3b82f6', fontSize:'12px', fontWeight:600, cursor: downloadingKontrak3 ? 'not-allowed' : 'pointer', opacity: downloadingKontrak3 ? 0.6 : 1 }}>
                              <FileText size={13}/>{downloadingKontrak3 ? 'Memproses...' : 'Download Kontrak 3 (Mitra-Klien)'}
                            </button>
                          </>
                        )}
                      </div>

                      <div style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                        <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>
                          Financial — Biaya Admin
                          {item.invoice_admin_nomor ? <span style={{ color:'var(--text3)', fontWeight:500 }}> — No. {item.invoice_admin_nomor}</span> : null}
                        </p>
                        <p style={{ fontSize:'11px', color:'var(--text3)' }}>Tagihan: {item.biaya_admin ? 'Rp ' + Number(item.biaya_admin).toLocaleString('id-ID') : 'Belum diisi'}</p>
                        <button onClick={() => handleTagihBiayaAdmin(item)} disabled={tagihingAdmin || !item.biaya_admin}
                          style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'10px', color:'#f59e0b', fontSize:'12px', fontWeight:600, cursor: (tagihingAdmin || !item.biaya_admin) ? 'not-allowed' : 'pointer', opacity: (tagihingAdmin || !item.biaya_admin) ? 0.6 : 1 }}>
                          <FileText size={13}/>{tagihingAdmin ? 'Memproses...' : (item.invoice_admin_nomor ? 'Download Ulang Invoice' : 'Tagih Biaya Admin')}
                        </button>
                      </div>
                    </div>
                  )}

                  {item.status === 4 && (
                    <div style={{ marginBottom:'16px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                      <p style={{ fontSize:'12px', color:'var(--text2)' }}>
                        Kontrak sudah <strong>STOP</strong> (selesai pakai jasa){item.stop_at ? ' sejak ' + new Date(item.stop_at).toLocaleDateString('id-ID') : ''}.
                      </p>
                      <button onClick={() => handleLanjutkanLead(item)} disabled={lanjutkanId === item.id} style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'8px 12px', background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'10px', color:'#10b981', fontSize:'12px', fontWeight:600, cursor: lanjutkanId === item.id ? 'not-allowed' : 'pointer', opacity: lanjutkanId === item.id ? 0.6 : 1 }}>
                        {lanjutkanId === item.id ? 'Memproses...' : 'Lanjutkan'}
                      </button>
                    </div>
                  )}

                  {(item.status === 2 || item.status === 4) && (
                    <div style={{ marginBottom:'16px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
                      <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>Refund</p>
                      {item.refund_at ? (
                        <p style={{ fontSize:'11px', color:'var(--text2)' }}>
                          Sudah diproses: Rp {Number(item.refund_amount||0).toLocaleString('id-ID')} pada {new Date(item.refund_at).toLocaleDateString('id-ID')}
                          {item.refund_catatan ? ' — ' + item.refund_catatan : ''}
                        </p>
                      ) : (
                        <>
                          <input type="number" placeholder="Jumlah Refund (Rp)" value={refundForm.refund_amount}
                            onChange={e => setRefundForm(f => ({ ...f, refund_amount: e.target.value }))} style={inp} />
                          <input placeholder="Catatan (opsional)" value={refundForm.refund_catatan}
                            onChange={e => setRefundForm(f => ({ ...f, refund_catatan: e.target.value }))} style={inp} />
                          <button onClick={() => handleProsesRefund(item)} disabled={refundingId === item.id}
                            style={{ width:'100%', padding:'8px 12px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'10px', color:'#ef4444', fontSize:'12px', fontWeight:600, cursor: refundingId === item.id ? 'not-allowed' : 'pointer', opacity: refundingId === item.id ? 0.6 : 1 }}>
                            {refundingId === item.id ? 'Memproses...' : 'Proses Refund'}
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {(item.status === 0 || item.status === 3) && editLeadForm ? (
                    <div style={{ display:'flex', flexDirection:'column', gap:'12px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', marginBottom:'16px' }}>
                      <p style={{ fontSize:'12px', fontWeight:700, color:'var(--text)' }}>Edit Detail Leads</p>

                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
                        <div>
                          <label style={{ color:'var(--text3)', fontSize:'11px', display:'block', marginBottom:'4px' }}>Jenis Layanan</label>
                          <select value={editLeadForm.cms_layanan_id} onChange={e => setEditLeadForm((f: any) => ({ ...f, cms_layanan_id: e.target.value, tier_nama:'' }))} style={inp}>
                            <option value="">-- Pilih Layanan --</option>
                            {cmsLayananList.map((l: any) => <option key={l.id} value={l.id}>{l.nama}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={{ color:'var(--text3)', fontSize:'11px', display:'block', marginBottom:'4px' }}>Tier</label>
                          <select value={editLeadForm.tier_nama} onChange={e => setEditLeadForm((f: any) => ({ ...f, tier_nama: e.target.value }))} style={inp} disabled={!editLeadForm.cms_layanan_id || getTiersFor(editLeadForm.cms_layanan_id).length === 0}>
                            <option value="">-- Tanpa Tier --</option>
                            {getTiersFor(editLeadForm.cms_layanan_id).map((t: any, i: number) => { const val = t.frekuensi ? `${t.nama} - ${t.frekuensi}` : t.nama; return <option key={i} value={val}>{val}</option>; })}
                          </select>
                        </div>
                      </div>

                      <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>Referensi</p>
                      <select value={editLeadForm.referensi_tipe} onChange={e => setEditLeadForm((f: any) => ({ ...f, referensi_tipe: e.target.value, referensi_sub:'', referensi_klien_id:'', referensi_mitra_id:'', nama_referensi:'', kontak_referensi:'' }))} style={inp}>
                        <option value="">-- Pilih --</option>
                        {REFERENSI_TIPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                      {REFERENSI_SUB_OPTIONS[editLeadForm.referensi_tipe] && (
                        <select value={editLeadForm.referensi_sub} onChange={e => setEditLeadForm((f: any) => ({ ...f, referensi_sub: e.target.value }))} style={inp}>
                          <option value="">-- Pilih Sub --</option>
                          {REFERENSI_SUB_OPTIONS[editLeadForm.referensi_tipe].map((o: string) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      )}
                      {(editLeadForm.referensi_tipe === 'Keluarga' || editLeadForm.referensi_tipe === 'Teman') && (
                        <div style={{ position:'relative' }}>
                          <label style={{ color:'var(--text3)', fontSize:'11px', display:'block', marginBottom:'4px' }}>Klien Referensi</label>
                          {editSelectedReferensiKlien ? (
                            <div style={{ ...inp, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                              <span style={{ color:'var(--text)', fontWeight:600 }}>{editSelectedReferensiKlien.nama_lengkap || editSelectedReferensiKlien.user?.name}</span>
                              <button type="button" onClick={() => setEditLeadForm((f: any) => ({ ...f, referensi_klien_id:'' }))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', display:'flex' }}><X size={14}/></button>
                            </div>
                          ) : (
                            <>
                              <input value={editReferensiSearch} onChange={e => { setEditReferensiSearch(e.target.value); setShowEditReferensiResults(true); }} onFocus={() => setShowEditReferensiResults(true)} onBlur={() => setTimeout(() => setShowEditReferensiResults(false), 150)} style={inp} placeholder="Ketik nama klien referensi..." />
                              {showEditReferensiResults && editReferensiSearch.trim().length >= 2 && (
                                <div style={{ position:'absolute', zIndex:20, top:'100%', left:0, right:0, marginTop:'4px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'12px', maxHeight:'200px', overflowY:'auto', boxShadow:'0 8px 24px rgba(0,0,0,0.25)' }}>
                                  {editReferensiSearchResults.length === 0 ? (
                                    <div style={{ padding:'12px', fontSize:'12px', color:'var(--text3)' }}>Klien tidak ditemukan</div>
                                  ) : editReferensiSearchResults.map((k: any) => (
                                    <div key={k.id} onMouseDown={() => { setEditLeadForm((f: any) => ({ ...f, referensi_klien_id: k.id, nama_referensi: k.nama_lengkap || k.user?.name || '' })); setEditReferensiSearch(''); setShowEditReferensiResults(false); }} style={{ padding:'10px 12px', fontSize:'13px', color:'var(--text)', cursor:'pointer', borderBottom:'1px solid var(--border)' }}>
                                      <div style={{ fontWeight:600 }}>{k.nama_lengkap || k.user?.name || '-'}</div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                          <p style={{ color:'var(--text3)', fontSize:'11px', marginTop:'6px' }}>Atau isi manual:</p>
                          <input value={editLeadForm.nama_referensi} onChange={e => setEditLeadForm((f: any) => ({ ...f, nama_referensi: e.target.value }))} style={{...inp, marginTop:'6px'}} placeholder="Nama referensi" />
                        </div>
                      )}
                      {editLeadForm.referensi_tipe === 'Mitra' && (
                        <div style={{ position:'relative' }}>
                          <label style={{ color:'var(--text3)', fontSize:'11px', display:'block', marginBottom:'4px' }}>Mitra Referensi</label>
                          {editSelectedMitraReferensi ? (
                            <div style={{ ...inp, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                              <span style={{ color:'var(--text)', fontWeight:600 }}>{editSelectedMitraReferensi.user?.name}</span>
                              <button type="button" onClick={() => setEditLeadForm((f: any) => ({ ...f, referensi_mitra_id:'' }))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', display:'flex' }}><X size={14}/></button>
                            </div>
                          ) : (
                            <>
                              <input value={editMitraReferensiSearch} onChange={e => { setEditMitraReferensiSearch(e.target.value); setShowEditMitraReferensiResults(true); }} onFocus={() => setShowEditMitraReferensiResults(true)} onBlur={() => setTimeout(() => setShowEditMitraReferensiResults(false), 150)} style={inp} placeholder="Ketik nama mitra..." />
                              {showEditMitraReferensiResults && editMitraReferensiSearch.trim().length >= 2 && (
                                <div style={{ position:'absolute', zIndex:20, top:'100%', left:0, right:0, marginTop:'4px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'12px', maxHeight:'200px', overflowY:'auto', boxShadow:'0 8px 24px rgba(0,0,0,0.25)' }}>
                                  {editMitraReferensiSearchResults.length === 0 ? (
                                    <div style={{ padding:'12px', fontSize:'12px', color:'var(--text3)' }}>Mitra tidak ditemukan</div>
                                  ) : editMitraReferensiSearchResults.map((m: any) => (
                                    <div key={m.id} onMouseDown={() => { setEditLeadForm((f: any) => ({ ...f, referensi_mitra_id: m.id })); setEditMitraReferensiSearch(''); setShowEditMitraReferensiResults(false); }} style={{ padding:'10px 12px', fontSize:'13px', color:'var(--text)', cursor:'pointer', borderBottom:'1px solid var(--border)' }}>
                                      <div style={{ fontWeight:600 }}>{m.user?.name || '-'}</div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                      {editLeadForm.referensi_tipe === 'Institusi B2B' && (
                        <input value={editLeadForm.nama_referensi} onChange={e => setEditLeadForm((f: any) => ({ ...f, nama_referensi: e.target.value }))} style={inp} placeholder="Nama institusi" />
                      )}

                      <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>Data Cust/PJ</p>
                      <input value={editLeadForm.nama_leads} onChange={e => setEditLeadForm((f: any) => ({ ...f, nama_leads: e.target.value }))} style={inp} placeholder="Nama Cust/PJ" />
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
                        <input value={editLeadForm.kontak} onChange={e => setEditLeadForm((f: any) => ({ ...f, kontak: e.target.value }))} style={inp} placeholder="No. WA Cust/PJ" />
                        <input value={editLeadForm.no_rumah} onChange={e => setEditLeadForm((f: any) => ({ ...f, no_rumah: e.target.value }))} style={inp} placeholder="No. Rumah" />
                      </div>
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
                        <input value={editLeadForm.no_ktp_cust_pj} onChange={e => setEditLeadForm((f: any) => ({ ...f, no_ktp_cust_pj: e.target.value }))} style={inp} placeholder="No. KTP Cust/PJ" />
                        <input value={editLeadForm.hubungan_dengan_pasien} onChange={e => setEditLeadForm((f: any) => ({ ...f, hubungan_dengan_pasien: e.target.value }))} style={inp} placeholder="Hubungan dgn Pasien" />
                      </div>
                      <input type="email" value={editLeadForm.email_cust_pj} onChange={e => setEditLeadForm((f: any) => ({ ...f, email_cust_pj: e.target.value }))} style={inp} placeholder="Email Cust/PJ" />
                      <textarea value={editLeadForm.alamat_cust_pj} onChange={e => setEditLeadForm((f: any) => ({ ...f, alamat_cust_pj: e.target.value }))} style={{...inp, minHeight:'44px', resize:'vertical'}} placeholder="Alamat Cust/PJ" />

                      <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>Data Klien (Pasien)</p>
                      <input value={editLeadForm.nama_pasien} onChange={e => setEditLeadForm((f: any) => ({ ...f, nama_pasien: e.target.value }))} style={inp} placeholder="Nama Klien" />
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px' }}>
                        <input type="date" value={editLeadForm.tanggal_lahir_klien} onChange={e => setEditLeadForm((f: any) => ({ ...f, tanggal_lahir_klien: e.target.value }))} style={inp} />
                        <input readOnly value={calcUsiaFromDob(editLeadForm.tanggal_lahir_klien) != null ? calcUsiaFromDob(editLeadForm.tanggal_lahir_klien) + ' tahun' : ''} placeholder="Usia" style={{ ...inp, opacity:0.7 }} />
                        <select value={editLeadForm.jenis_kelamin_klien} onChange={e => setEditLeadForm((f: any) => ({ ...f, jenis_kelamin_klien: e.target.value }))} style={inp}>
                          <option value="">-- JK --</option>
                          <option value="L">Laki-laki</option>
                          <option value="P">Perempuan</option>
                        </select>
                      </div>
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px' }}>
                        <input value={editLeadForm.tinggi_badan} onChange={e => setEditLeadForm((f: any) => ({ ...f, tinggi_badan: e.target.value }))} style={inp} placeholder="TB (cm)" />
                        <input value={editLeadForm.berat_badan} onChange={e => setEditLeadForm((f: any) => ({ ...f, berat_badan: e.target.value }))} style={inp} placeholder="BB (kg)" />
                        <select value={editLeadForm.agama_klien} onChange={e => setEditLeadForm((f: any) => ({ ...f, agama_klien: e.target.value }))} style={inp}>
                          <option value="">-- Agama --</option>
                          {AGAMA_KLIEN.map(a => <option key={a}>{a}</option>)}
                        </select>
                      </div>
                      <textarea value={editLeadForm.alamat_klien} onChange={e => setEditLeadForm((f: any) => ({ ...f, alamat_klien: e.target.value }))} style={{...inp, minHeight:'44px', resize:'vertical'}} placeholder="Alamat Klien 1" />
                      <textarea value={editLeadForm.alamat_klien_2} onChange={e => setEditLeadForm((f: any) => ({ ...f, alamat_klien_2: e.target.value }))} style={{...inp, minHeight:'40px', resize:'vertical'}} placeholder="Alamat Klien 2 (opsional)" />
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
                        <input value={editLeadForm.diagnosis_awal} onChange={e => setEditLeadForm((f: any) => ({ ...f, diagnosis_awal: e.target.value }))} style={inp} placeholder="Diagnosis Awal" />
                        <input value={editLeadForm.alat_pendukung} onChange={e => setEditLeadForm((f: any) => ({ ...f, alat_pendukung: e.target.value }))} style={inp} placeholder="Alat Pendukung" />
                      </div>
                      <textarea value={editLeadForm.deskripsi_diagnosa} onChange={e => setEditLeadForm((f: any) => ({ ...f, deskripsi_diagnosa: e.target.value }))} style={{...inp, minHeight:'44px', resize:'vertical'}} placeholder="Deskripsi Diagnosa" />
                      <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                        {[0,1,2,3,4].map(i => (
                          <input key={i} value={editLeadForm.alat_medis[i] || ''} onChange={e => setEditLeadForm((f: any) => { const arr = [...f.alat_medis]; arr[i] = e.target.value; return { ...f, alat_medis: arr }; })} style={inp} placeholder={`Almed ${i+1} (opsional)`} />
                        ))}
                      </div>
                      <textarea value={editLeadForm.catatan} onChange={e => setEditLeadForm((f: any) => ({ ...f, catatan: e.target.value }))} style={{...inp, minHeight:'50px', resize:'vertical'}} placeholder="Catatan" />

                      <button onClick={() => handleSaveEditLead(item)} disabled={savingEditLead}
                        style={{ width:'100%', padding:'10px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor: savingEditLead ? 'not-allowed' : 'pointer', opacity: savingEditLead ? 0.6 : 1 }}>
                        {savingEditLead ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
                      {buildLeadDetailRows(item).map(row => (
                        <div key={row.label}>
                          <p style={{ color:'var(--text3)', fontSize:'11px' }}>{row.label}</p>
                          <p style={{ color:'var(--text)', fontSize:'13px', fontWeight:600 }}>{row.value}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Exchange Historis - hanya muncul kalau lead ini sudah punya riwayat Exchange */}
                  {relatedExchanges.length > 0 && (
                    <div style={{ marginTop:'16px' }}>
                      <p style={{ color:'var(--text3)', fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:'8px' }}>Exchange Historis</p>
                      <div style={{ overflowX:'auto', border:'1px solid var(--border)', borderRadius:'10px' }}>
                        <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'420px' }}>
                          <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                            {['Tanggal','NIM','Nama Mitra','Alasan','Adendum'].map(h => (
                              <th key={h} style={{ padding:'8px 10px', textAlign:'left', fontSize:'10px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                            ))}
                          </tr></thead>
                          <tbody>
                            {relatedExchanges.map((e: any, i: number) => (
                              <tr key={e.id||i} style={{ borderBottom:'1px solid var(--border)' }}>
                                <td style={{ padding:'8px 10px', fontSize:'12px', color:'var(--text2)' }}>{e.exchanged_at ? new Date(e.exchanged_at).toLocaleDateString('id-ID') : '-'}</td>
                                <td style={{ padding:'8px 10px', fontSize:'12px', color:'var(--text2)' }}>{e.nomor||'-'}</td>
                                <td style={{ padding:'8px 10px', fontSize:'12px', fontWeight:600, color:'var(--text)' }}>{e.mitra_baru?.user?.name||'-'}</td>
                                <td style={{ padding:'8px 10px', fontSize:'12px', color:'var(--text2)', maxWidth:'160px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.alasan||'-'}</td>
                                <td style={{ padding:'8px 10px', fontSize:'12px' }}>
                                  <button onClick={() => handleDownloadAdendum(e.id, e.nomor_adendum)} disabled={downloadingAdendumId === e.id}
                                    style={{ display:'flex', alignItems:'center', gap:'4px', padding:'5px 8px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'8px', color:'#3b82f6', fontSize:'11px', fontWeight:600, cursor: downloadingAdendumId === e.id ? 'not-allowed' : 'pointer', opacity: downloadingAdendumId === e.id ? 0.6 : 1 }}>
                                    <FileText size={12}/>{downloadingAdendumId === e.id ? '...' : 'PDF'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <button onClick={() => downloadBlob(buildSimplePdfBlob('Detail Leads — '+(item.nomor||item.id), 'Mikala Global Medika', buildLeadDetailRows(item)), 'leads-'+(item.nomor||item.id)+'.pdf')}
                    style={{ marginTop:'16px', width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
                    <Download size={14}/>Download PDF
                  </button>
                </div>
              );
            })() : (() => {
              const item = leadDetail.item;
              return (
                <div>
                  <div style={{ background:'linear-gradient(135deg, #8b5cf6, #7c3aed)', borderRadius:'14px', padding:'14px', marginBottom:'16px' }}>
                    <p style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px' }}>Nomor Exchange</p>
                    <p style={{ color:'white', fontWeight:700, fontSize:'16px' }}>{item.nomor || '#'+item.id}</p>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
                    {buildExchangeDetailRows(item).map(row => (
                      <div key={row.label}>
                        <p style={{ color:'var(--text3)', fontSize:'11px' }}>{row.label}</p>
                        <p style={{ color:'var(--text)', fontSize:'13px', fontWeight:600 }}>{row.value}</p>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => downloadBlob(buildSimplePdfBlob('Detail Exchange — '+(item.nomor||item.id), 'Mikala Global Medika', buildExchangeDetailRows(item)), 'exchange-'+(item.nomor||item.id)+'.pdf')}
                    style={{ marginTop:'16px', width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
                    <Download size={14}/>Download PDF
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal Form Order */}
      {showFormOrder && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'520px', padding:'24px', margin:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Buat Order Layanan</h2>
              <button onClick={() => setShowFormOrder(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleCreateOrder} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Klien *</label>
                  <select required value={formOrder.klien_id} onChange={e => setFormOrder(p => ({...p, klien_id: e.target.value}))} style={inp}>
                    <option value="">-- Pilih Klien --</option>
                    {klien.map((k: any) => <option key={k.id} value={k.id}>{k.nama_lengkap||k.user?.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Mitra (opsional)</label>
                  <select value={formOrder.mitra_id} onChange={e => setFormOrder(p => ({...p, mitra_id: e.target.value}))} style={inp}>
                    <option value="">-- Auto assign --</option>
                    {mitraList.map((m: any) => <option key={m.id} value={m.id}>{m.user?.name} ({m.status})</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tipe Layanan *</label>
                <select required value={formOrder.layanan_type} onChange={e => setFormOrder(p => ({...p, layanan_type: e.target.value}))} style={inp}>
                  {['homecare_harian','homecare_live_in','medical_checkup','konsultasi','fisioterapi','perawatan_luka','vaksinasi','lainnya'].map(t => (
                    <option key={t} value={t}>{t.replace(/_/g,' ')}</option>
                  ))}
                </select>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tanggal Mulai *</label>
                  <input required type="date" value={formOrder.tanggal_mulai} onChange={e => setFormOrder(p => ({...p, tanggal_mulai: e.target.value}))} style={inp} />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tanggal Selesai</label>
                  <input type="date" value={formOrder.tanggal_selesai} onChange={e => setFormOrder(p => ({...p, tanggal_selesai: e.target.value}))} style={inp} />
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Lokasi</label>
                <input value={formOrder.lokasi} onChange={e => setFormOrder(p => ({...p, lokasi: e.target.value}))} style={inp} placeholder="Alamat layanan" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Harga/Shift (Rp) *</label>
                  <input required type="number" value={formOrder.harga_per_shift} onChange={e => setFormOrder(p => ({...p, harga_per_shift: e.target.value}))} style={inp} placeholder="150000" />
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Total Shift *</label>
                  <input required type="number" value={formOrder.total_shift} onChange={e => setFormOrder(p => ({...p, total_shift: e.target.value}))} style={inp} placeholder="1" />
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Deskripsi</label>
                <textarea value={formOrder.deskripsi} onChange={e => setFormOrder(p => ({...p, deskripsi: e.target.value}))} style={{...inp, minHeight:'60px', resize:'vertical'}} placeholder="Kebutuhan khusus..." />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => setShowFormOrder(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingOrder} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingOrder ? 'Membuat...' : 'Buat Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Klien */}
      {showFormKlien && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'480px', padding:'24px', margin:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Daftarkan Klien Baru</h2>
              <button onClick={() => setShowFormKlien(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleRegisterKlien} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              {[
                { key:'nama', label:'Nama Lengkap *', type:'text', placeholder:'Nama klien' },
                { key:'email', label:'Email *', type:'email', placeholder:'email@contoh.com' },
                { key:'phone', label:'Nomor HP *', type:'text', placeholder:'08xxxxxxxxxx' },
                { key:'password', label:'Password *', type:'password', placeholder:'Min. 8 karakter' },
                { key:'alamat', label:'Alamat *', type:'text', placeholder:'Alamat lengkap' },
                { key:'kota', label:'Kota', type:'text', placeholder:'Jakarta' },
                { key:'provinsi', label:'Provinsi', type:'text', placeholder:'DKI Jakarta' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>{f.label}</label>
                  <input type={f.type} value={(formKlien as any)[f.key]} onChange={e => setFormKlien(p => ({...p, [f.key]: e.target.value}))} placeholder={f.placeholder} style={inp} />
                </div>
              ))}
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tipe Klien</label>
                <select value={formKlien.tipe} onChange={e => setFormKlien(p => ({...p, tipe: e.target.value}))} style={inp}>
                  {['individu','keluarga','rumah_sakit','panti_jompo','klinik'].map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
                </select>
              </div>
              <div style={{ display:'flex', gap:'10px', marginTop:'4px' }}>
                <button type="button" onClick={() => setShowFormKlien(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingKlien} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingKlien ? 'Mendaftarkan...' : 'Daftarkan Klien'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Pasien */}
      {showFormPasien && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'480px', padding:'24px', margin:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Daftarkan Pasien</h2>
              <button onClick={() => setShowFormPasien(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleRegisterPasien} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Klien *</label>
                <select required value={formPasien.klien_id} onChange={e => setFormPasien(p => ({...p, klien_id: e.target.value}))} style={inp}>
                  <option value="">-- Pilih Klien --</option>
                  {klien.map((k: any) => <option key={k.id} value={k.id}>{k.nama_lengkap||k.user?.name}</option>)}
                </select>
              </div>
              {[
                { key:'nama_lengkap', label:'Nama Lengkap *', type:'text', placeholder:'Nama pasien' },
                { key:'tanggal_lahir', label:'Tanggal Lahir *', type:'date', placeholder:'' },
                { key:'alamat', label:'Alamat *', type:'text', placeholder:'Alamat pasien' },
                { key:'riwayat_penyakit', label:'Riwayat Penyakit', type:'text', placeholder:'Penyakit yang pernah diderita' },
                { key:'alergi', label:'Alergi', type:'text', placeholder:'Alergi obat, makanan, dll' },
                { key:'kontak_darurat_nama', label:'Nama Kontak Darurat', type:'text', placeholder:'Nama' },
                { key:'kontak_darurat_phone', label:'HP Kontak Darurat', type:'text', placeholder:'08xxxxxxxxxx' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>{f.label}</label>
                  <input type={f.type} value={(formPasien as any)[f.key]} onChange={e => setFormPasien(p => ({...p, [f.key]: e.target.value}))} placeholder={f.placeholder} style={inp} />
                </div>
              ))}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Jenis Kelamin</label>
                  <select value={formPasien.jenis_kelamin} onChange={e => setFormPasien(p => ({...p, jenis_kelamin: e.target.value}))} style={inp}>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Golongan Darah</label>
                  <select value={formPasien.golongan_darah} onChange={e => setFormPasien(p => ({...p, golongan_darah: e.target.value}))} style={inp}>
                    <option value="">-</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="AB">AB</option>
                    <option value="O">O</option>
                  </select>
                </div>
              </div>
              <div style={{ display:'flex', gap:'10px', marginTop:'4px' }}>
                <button type="button" onClick={() => setShowFormPasien(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingPasien} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {savingPasien ? 'Mendaftarkan...' : 'Daftarkan Pasien'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Feedback */}
      {showFormFeedback && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', borderRadius:'20px', padding:'24px', width:'100%', maxWidth:'420px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'16px' }}>
              <h3 style={{ fontWeight:700, fontSize:'16px', color:'var(--text)' }}>Form Feedback Klien</h3>
              <button onClick={() => setShowFormFeedback(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={15}/></button>
            </div>
            <form onSubmit={handleSubmitFeedback} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'6px' }}>Pilih Klien</label>
                <select required value={formFeedback.klien_id} onChange={e => setFormFeedback(p => ({...p, klien_id: e.target.value}))} style={inp}>
                  <option value="">-- Pilih Klien --</option>
                  {klien.map((k: any) => <option key={k.id} value={k.id}>{k.nama_lengkap||k.user?.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'6px' }}>Rating</label>
                <div style={{ display:'flex', gap:'8px' }}>
                  {[1,2,3,4,5].map(n => (
                    <button key={n} type="button" onClick={() => setFormFeedback(p => ({...p, rating: String(n)}))}
                      style={{ width:'40px', height:'40px', borderRadius:'10px', border:'1px solid var(--border)', background: Number(formFeedback.rating)>=n?'rgba(245,158,11,0.2)':'var(--glass)', cursor:'pointer', color: Number(formFeedback.rating)>=n?'#f59e0b':'var(--text3)', fontWeight:700 }}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'6px' }}>Tipe Feedback</label>
                <select value={formFeedback.tipe} onChange={e => setFormFeedback(p => ({...p, tipe: e.target.value}))} style={inp}>
                  <option value="layanan">Layanan</option>
                  <option value="mitra">Mitra</option>
                  <option value="umum">Umum</option>
                </select>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'6px' }}>Catatan</label>
                <textarea value={formFeedback.catatan} onChange={e => setFormFeedback(p => ({...p, catatan: e.target.value}))} style={{...inp, minHeight:'80px', resize:'vertical'}} placeholder="Catatan feedback..." />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => setShowFormFeedback(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={savingFeedback} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #ec4899, #8b5cf6)', border:'none', borderRadius:'12px', color:'white', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
                  {savingFeedback ? 'Menyimpan...' : 'Simpan Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail */}
      {detail && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'480px', padding:'24px', maxHeight:'85vh', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'16px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>
                {activeTab === 'layanan' ? 'Detail Order' : 'Detail'}
              </h2>
              <button onClick={() => setDetail(null)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>

            {(activeTab === 'layanan') ? (
              <div>
                {/* Order header */}
                <div style={{ background:'linear-gradient(135deg, #ec4899, #8b5cf6)', borderRadius:'14px', padding:'14px', marginBottom:'16px' }}>
                  <p style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px' }}>Order Number</p>
                  <p style={{ color:'white', fontWeight:700, fontSize:'16px' }}>{detail.order_number||'#'+detail.id}</p>
                  <div style={{ display:'flex', gap:'8px', marginTop:'8px' }}>
                    {(() => { const cfg = statusMap[detail.status]||statusMap.pending; return (
                      <span style={{ background:'rgba(255,255,255,0.2)', color:'white', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>{cfg.label}</span>
                    ); })()}
                  </div>
                </div>

                {[
                  { label:'Klien', value: detail.klien?.nama_lengkap || detail.klien?.user?.name || '-' },
                  { label:'Mitra', value: detail.mitra?.user?.name || detail.mitra?.nama_lengkap || 'Belum assign' },
                  { label:'Pasien', value: detail.pasien?.nama_lengkap || '-' },
                  { label:'Tipe Layanan', value: (detail.tipe_layanan||'-').replace(/_/g,' ') },
                  { label:'Lokasi', value: detail.lokasi || detail.alamat_layanan || '-' },
                  { label:'Tanggal Mulai', value: detail.tanggal_mulai ? new Date(detail.tanggal_mulai).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}) : '-' },
                  { label:'Tanggal Selesai', value: detail.tanggal_selesai ? new Date(detail.tanggal_selesai).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}) : 'Ongoing' },
                  { label:'Durasi', value: detail.durasi_hari ? detail.durasi_hari+' hari' : '-' },
                  { label:'Harga/Hari', value: detail.harga_per_hari ? 'Rp '+Number(detail.harga_per_hari).toLocaleString('id') : '-' },
                  { label:'Total', value: 'Rp '+Number(detail.total||detail.total_amount||0).toLocaleString('id') },
                  { label:'Catatan', value: detail.catatan || '-' },
                ].map(item => (
                  <div key={item.label} style={{ display:'flex', gap:'12px', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
                    <span style={{ color:'var(--text3)', fontSize:'12px', minWidth:'120px', flexShrink:0 }}>{item.label}</span>
                    <span style={{ color:'var(--text)', fontSize:'13px', fontWeight:500, textTransform:'capitalize' }}>{item.value}</span>
                  </div>
                ))}

                <div style={{ marginTop:'16px' }}>
                  <p style={{ color:'var(--text3)', fontSize:'12px', marginBottom:'8px' }}>Update Status:</p>
                  <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
                    {Object.entries(statusMap).map(([s,cfg]: any) => (
                      <button key={s} onClick={() => updateLayananStatus(detail.id, s)}
                        style={{ padding:'7px 12px', borderRadius:'10px', border:'1px solid '+cfg.border, background: detail.status===s?cfg.bg:'transparent', color:cfg.color, fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                        {cfg.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {Object.entries(detail).filter(([k]) => !['id','created_at','updated_at','deleted_at','user','klien','mitra','pasien'].includes(k)).map(([k,v]: any) => (
                  <div key={k} style={{ display:'flex', gap:'12px', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
                    <span style={{ color:'var(--text3)', fontSize:'12px', minWidth:'120px', textTransform:'capitalize', flexShrink:0 }}>{k.replace(/_/g,' ')}</span>
                    <span style={{ color:'var(--text)', fontSize:'13px' }}>{typeof v==='object'?'-':String(v??'-')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
