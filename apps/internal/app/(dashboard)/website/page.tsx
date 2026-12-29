'use client';
import { useEffect, useState } from 'react';
import { apiClient } from '@mikala/lib';
import { FileText, Image, Star, Settings, Plus, X, Edit2, Trash2, Eye, Upload, BarChart2, Globe, Building2, Link2 } from 'lucide-react';
import { toWibInput } from '@/lib/jadwalWib';
import RichEditor from '../../../components/RichEditor';
import LinktreeEditor from '../../../components/LinktreeEditor';

const TABS = [
  { key:'artikel',   label:'Artikel',   icon: FileText },
  { key:'layanan',   label:'Layanan',   icon: Globe },
  { key:'penunjang', label:'Penunjang Kesehatan', icon: BarChart2 },
  { key:'galeri',    label:'Galeri',    icon: Image },
  { key:'testimoni', label:'Testimoni', icon: Star },
  { key:'perusahaan', label:'Perusahaan', icon: Building2 },
  { key:'linktree',  label:'Linktree',  icon: Link2 },
  { key:'settings',  label:'Settings',  icon: Settings },
];

const inp = { width:'100%', padding:'9px 12px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'10px', color:'var(--text)', fontSize:'13px', outline:'none' };

export default function WebsitePage() {
  const [activeTab, setActiveTab] = useState('artikel');
  const [artikel, setArtikel] = useState<any[]>([]);
  const [layanan, setLayanan] = useState<any[]>([]);
  const [penunjang, setPenunjang] = useState<any[]>([]);
  const [galeri, setGaleri] = useState<any[]>([]);
  const [testimoni, setTestimoni] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [artikelPage, setArtikelPage] = useState(1);
  const [artikelTotal, setArtikelTotal] = useState(0);
  const [artikelLastPage, setArtikelLastPage] = useState(1);
  const PER_PAGE = 10;

  // Forms
  const [formArtikel, setFormArtikel] = useState({ judul:'', slug:'', excerpt:'', konten:'', thumbnail:'', thumbnail_caption:'', kategori:'Artikel Kesehatan', status:'published', published_at:'' });
  const [formLayanan, setFormLayanan] = useState({ nama:'', subjudul:'', deskripsi:'', deskripsi_panjang:'', gambar:'', icon:'', wa_link:'http://wa.me/6282114488878', urutan:'1', is_active:true, meta_title:'', meta_description:'' });
  const [layananManfaat, setLayananManfaat] = useState<string[]>([]);
  const [layananTiers, setLayananTiers] = useState<{ nama:string; frekuensi:string; harga_bulanan:string; harga_harian:string; deskripsi:string; gambar:string }[]>([]);
  const [formPenunjang, setFormPenunjang] = useState({ nama:'', tipe:'', deskripsi:'', deskripsi_panjang:'', icon:'', gambar:'', wa_link:'http://wa.me/6282114488878', urutan:'1', is_active:true, meta_title:'', meta_description:'' });
  const [penunjangManfaat, setPenunjangManfaat] = useState<string[]>([]);
  const [formGaleri, setFormGaleri] = useState({ judul:'', url:'', kategori:'', deskripsi:'' });
  const TESTI_KOSONG = { nama:'', layanan:'', rating:5, komentar:'', foto:'', status:'approved' };
  const [formTesti, setFormTesti] = useState<any>(TESTI_KOSONG);
  const [formSettings, setFormSettings] = useState<any>({});
  const [heroSlides, setHeroSlides] = useState<{ image:string; title:string; subtitle:string }[]>([]);
  const [profileImages, setProfileImages] = useState<string[]>([]);
  const [alasanList, setAlasanList] = useState<{ icon:string; judul:string; deskripsi:string; gambar?:string }[]>([]);
  const [sertifikatImages, setSertifikatImages] = useState<string[]>([]);
  const [prshHeroImages, setPrshHeroImages] = useState<string[]>([]);
  const [prshMisiList, setPrshMisiList] = useState<string[]>([]);
  const [prshLegalitasImages, setPrshLegalitasImages] = useState<string[]>([]);
  const [prshChecklist, setPrshChecklist] = useState<string[]>([]);
  const [prshMgaImages, setPrshMgaImages] = useState<string[]>([]);
  const [layananHeroImages, setLayananHeroImages] = useState<string[]>([]);
  const [footerSocialIcons, setFooterSocialIcons] = useState<{ label:string; url:string; icon:string }[]>([]);

  useEffect(() => { fetchData(); }, [activeTab, artikelPage]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'artikel') {
        const r: any = await apiClient.get(`/internal/cms/artikel?page=${artikelPage}&per_page=${PER_PAGE}`);
        const d = r.data?.data;
        if (d?.data) {
          setArtikel(d.data);
          setArtikelTotal(d.total || 0);
          setArtikelLastPage(d.last_page || 1);
        } else {
          setArtikel(Array.isArray(d) ? d : []);
        }
      } else if (activeTab === 'layanan') {
        const r: any = await apiClient.get('/internal/cms/layanan');
        setLayanan(Array.isArray(r.data?.data) ? r.data.data : []);
      } else if (activeTab === 'penunjang') {
        const r: any = await apiClient.get('/internal/cms/penunjang');
        setPenunjang(Array.isArray(r.data?.data) ? r.data.data : []);
      } else if (activeTab === 'galeri') {
        const r: any = await apiClient.get('/internal/cms/galeri');
        setGaleri(Array.isArray(r.data?.data) ? r.data.data : []);
      } else if (activeTab === 'testimoni') {
        const [r, rl]: any = await Promise.all([apiClient.get('/internal/cms/testimoni'), apiClient.get('/internal/cms/layanan').catch(() => null)]);
        setTestimoni(Array.isArray(r.data?.data) ? r.data.data : []);
        if (Array.isArray(rl?.data?.data)) setLayanan(rl.data.data); // saran isian kolom Layanan
      } else if (activeTab === 'settings' || activeTab === 'perusahaan') {
        const r: any = await apiClient.get('/internal/cms/settings');
        const s = r.data?.data || {};
        setSettings(s);
        setFormSettings(s);
        const parseArr = (raw: any): any[] => {
          try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            return Array.isArray(parsed) ? parsed : [];
          } catch { return []; }
        };
        setHeroSlides(parseArr(s.hero_slides));
        setProfileImages(parseArr(s.profile_images));
        setAlasanList(parseArr(s.alasan_list));
        setSertifikatImages(parseArr(s.sertifikat_images));
        setPrshHeroImages(parseArr(s.prsh_hero_images));
        setPrshMisiList(parseArr(s.prsh_misi_list));
        setPrshLegalitasImages(parseArr(s.prsh_legalitas_images));
        setPrshChecklist(parseArr(s.prsh_checklist_list));
        setPrshMgaImages(parseArr(s.prsh_mga_images));
        setLayananHeroImages(parseArr(s.layanan_hero_images));
        setFooterSocialIcons(parseArr(s.footer_social_icons));
      }
    } catch {}
    setLoading(false);
  };

  const handleUpload = async (file: File, setter: (url: string) => void) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'mgm/cms');
      const res: any = await apiClient.post('/internal/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data?.success) setter(res.data.url);
      else alert('Upload gagal: ' + (res.data?.message || 'unknown response'));
    } catch(e: any) {
      console.error('Upload error', e);
      alert('Upload gagal: ' + (e.response?.data?.message || e.response?.status || e.message || 'unknown error'));
    }
  };

  const handleSaveArtikel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = formArtikel.slug || formArtikel.judul.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const payload = { ...formArtikel, slug };
      if (editItem) await apiClient.patch('/internal/cms/artikel/'+editItem.id, payload);
      else await apiClient.post('/internal/cms/artikel', payload);
      setShowForm(false); setEditItem(null);
      setFormArtikel({ judul:'', slug:'', excerpt:'', konten:'', thumbnail:'', thumbnail_caption:'', kategori:'Artikel Kesehatan', status:'published', published_at:'' });
      fetchData();
    } catch(e: any) { alert(e.response?.data?.message || 'Gagal'); }
    setSaving(false);
  };

  const handleSaveLayanan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formLayanan, manfaat: JSON.stringify(layananManfaat), tier_data: JSON.stringify(layananTiers.filter(t => t.nama.trim())) };
      if (editItem) await apiClient.patch('/internal/cms/layanan/'+editItem.id, payload);
      else await apiClient.post('/internal/cms/layanan', payload);
      setShowForm(false); setEditItem(null);
      setFormLayanan({ nama:'', subjudul:'', deskripsi:'', deskripsi_panjang:'', gambar:'', icon:'', wa_link:'http://wa.me/6282114488878', urutan:'1', is_active:true, meta_title:'', meta_description:'' });
      setLayananManfaat([]);
      setLayananTiers([]);
      fetchData();
    } catch(e: any) { alert(e.response?.data?.message || 'Gagal'); }
    setSaving(false);
  };

  const addLayananManfaat = () => setLayananManfaat(p => [...p, '']);
  const removeLayananManfaat = (i: number) => setLayananManfaat(p => p.filter((_, idx) => idx !== i));

  const addLayananTier = () => setLayananTiers(p => [...p, { nama:'', frekuensi:'', harga_bulanan:'', harga_harian:'', deskripsi:'', gambar:'' }]);
  const removeLayananTier = (i: number) => setLayananTiers(p => p.filter((_, idx) => idx !== i));
  const updateLayananTier = (i: number, field: string, val: string) => setLayananTiers(p => p.map((t, idx) => idx === i ? {...t, [field]: val} : t));
  const updateLayananManfaat = (i: number, val: string) => setLayananManfaat(p => p.map((s, idx) => idx === i ? val : s));

  const handleSavePenunjang = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formPenunjang, manfaat: JSON.stringify(penunjangManfaat) };
      if (editItem) await apiClient.patch('/internal/cms/penunjang/'+editItem.id, payload);
      else await apiClient.post('/internal/cms/penunjang', payload);
      setShowForm(false); setEditItem(null);
      setFormPenunjang({ nama:'', tipe:'', deskripsi:'', deskripsi_panjang:'', icon:'', gambar:'', wa_link:'http://wa.me/6282114488878', urutan:'1', is_active:true, meta_title:'', meta_description:'' });
      setPenunjangManfaat([]);
      fetchData();
    } catch(e: any) { alert(e.response?.data?.message || 'Gagal'); }
    setSaving(false);
  };

  const addPenunjangManfaat = () => setPenunjangManfaat(p => [...p, '']);
  const removePenunjangManfaat = (i: number) => setPenunjangManfaat(p => p.filter((_, idx) => idx !== i));
  const updatePenunjangManfaat = (i: number, val: string) => setPenunjangManfaat(p => p.map((s, idx) => idx === i ? val : s));

  const handleSaveGaleri = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formGaleri.kategori) { alert('Pilih Kategori terlebih dahulu.'); return; }
    setSaving(true);
    try {
      await apiClient.post('/internal/cms/galeri', formGaleri);
      setShowForm(false);
      setFormGaleri({ judul:'', url:'', kategori:'', deskripsi:'' });
      fetchData();
    } catch(e: any) { alert(e.response?.data?.message || 'Gagal'); }
    setSaving(false);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formSettings,
        hero_slides: JSON.stringify(heroSlides),
        profile_images: JSON.stringify(profileImages),
        alasan_list: JSON.stringify(alasanList),
        sertifikat_images: JSON.stringify(sertifikatImages),
        prsh_hero_images: JSON.stringify(prshHeroImages),
        prsh_misi_list: JSON.stringify(prshMisiList),
        prsh_legalitas_images: JSON.stringify(prshLegalitasImages),
        prsh_checklist_list: JSON.stringify(prshChecklist),
        prsh_mga_images: JSON.stringify(prshMgaImages),
        layanan_hero_images: JSON.stringify(layananHeroImages),
        footer_social_icons: JSON.stringify(footerSocialIcons),
      };
      await apiClient.post('/internal/cms/settings', payload);
      alert('Settings tersimpan!');
      fetchData();
    } catch(e: any) { alert('Gagal'); }
    setSaving(false);
  };

  const addHeroSlide = () => setHeroSlides(p => [...p, { image:'', title:'', subtitle:'' }]);
  const removeHeroSlide = (i: number) => setHeroSlides(p => p.filter((_, idx) => idx !== i));
  const updateHeroSlide = (i: number, patch: Partial<{ image:string; title:string; subtitle:string }>) =>
    setHeroSlides(p => p.map((s, idx) => idx === i ? { ...s, ...patch } : s));
  const moveHeroSlide = (i: number, dir: -1 | 1) => setHeroSlides(p => {
    const j = i + dir;
    if (j < 0 || j >= p.length) return p;
    const copy = [...p];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });

  const addProfileImage = () => setProfileImages(p => [...p, '']);
  const removeProfileImage = (i: number) => setProfileImages(p => p.filter((_, idx) => idx !== i));
  const updateProfileImage = (i: number, url: string) => setProfileImages(p => p.map((s, idx) => idx === i ? url : s));

  const addAlasan = () => setAlasanList(p => [...p, { icon:'✅', judul:'', deskripsi:'', gambar:'' }]);
  const removeAlasan = (i: number) => setAlasanList(p => p.filter((_, idx) => idx !== i));
  const updateAlasan = (i: number, patch: Partial<{ icon:string; judul:string; deskripsi:string; gambar:string }>) =>
    setAlasanList(p => p.map((s, idx) => idx === i ? { ...s, ...patch } : s));
  const moveAlasan = (i: number, dir: -1 | 1) => setAlasanList(p => {
    const j = i + dir;
    if (j < 0 || j >= p.length) return p;
    const copy = [...p];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });

  const addSertifikatImage = () => setSertifikatImages(p => [...p, '']);
  const removeSertifikatImage = (i: number) => setSertifikatImages(p => p.filter((_, idx) => idx !== i));
  const updateSertifikatImage = (i: number, url: string) => setSertifikatImages(p => p.map((s, idx) => idx === i ? url : s));

  const addPrshHeroImage = () => setPrshHeroImages(p => [...p, '']);
  const removePrshHeroImage = (i: number) => setPrshHeroImages(p => p.filter((_, idx) => idx !== i));
  const updatePrshHeroImage = (i: number, url: string) => setPrshHeroImages(p => p.map((s, idx) => idx === i ? url : s));

  const addPrshMisi = () => setPrshMisiList(p => [...p, '']);
  const removePrshMisi = (i: number) => setPrshMisiList(p => p.filter((_, idx) => idx !== i));
  const updatePrshMisi = (i: number, val: string) => setPrshMisiList(p => p.map((s, idx) => idx === i ? val : s));

  const addPrshLegalitasImage = () => setPrshLegalitasImages(p => [...p, '']);
  const removePrshLegalitasImage = (i: number) => setPrshLegalitasImages(p => p.filter((_, idx) => idx !== i));
  const updatePrshLegalitasImage = (i: number, url: string) => setPrshLegalitasImages(p => p.map((s, idx) => idx === i ? url : s));

  const addPrshChecklist = () => setPrshChecklist(p => [...p, '']);
  const removePrshChecklist = (i: number) => setPrshChecklist(p => p.filter((_, idx) => idx !== i));
  const updatePrshChecklist = (i: number, val: string) => setPrshChecklist(p => p.map((s, idx) => idx === i ? val : s));

  const addPrshMgaImage = () => setPrshMgaImages(p => [...p, '']);
  const removePrshMgaImage = (i: number) => setPrshMgaImages(p => p.filter((_, idx) => idx !== i));
  const updatePrshMgaImage = (i: number, url: string) => setPrshMgaImages(p => p.map((s, idx) => idx === i ? url : s));

  const addLayananHeroImage = () => setLayananHeroImages(p => [...p, '']);
  const removeLayananHeroImage = (i: number) => setLayananHeroImages(p => p.filter((_, idx) => idx !== i));
  const updateLayananHeroImage = (i: number, url: string) => setLayananHeroImages(p => p.map((s, idx) => idx === i ? url : s));

  const addFooterSocial = () => setFooterSocialIcons(p => [...p, { label:'', url:'', icon:'' }]);
  const removeFooterSocial = (i: number) => setFooterSocialIcons(p => p.filter((_, idx) => idx !== i));
  const updateFooterSocial = (i: number, patch: Partial<{ label:string; url:string; icon:string }>) =>
    setFooterSocialIcons(p => p.map((s, idx) => idx === i ? { ...s, ...patch } : s));

  const handleDelete = async (type: string, id: number) => {
    if (!confirm('Hapus item ini?')) return;
    try {
      await apiClient.delete(`/internal/cms/${type}/${id}`);
      fetchData();
    } catch {}
  };

  const handleSaveTestimoni = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formTesti, rating: Number(formTesti.rating) || 5 };
      if (editItem) await apiClient.patch('/internal/cms/testimoni/' + editItem.id, payload);
      else await apiClient.post('/internal/cms/testimoni', payload);
      setShowForm(false); setEditItem(null); setFormTesti(TESTI_KOSONG);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Gagal menyimpan testimoni');
    } finally { setSaving(false); }
  };

  const handleApproveTestimoni = async (id: number, status: string) => {
    try {
      await apiClient.patch('/internal/cms/testimoni/'+id, { status });
      fetchData();
    } catch {}
  };

  const cardStyle = { background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'20px', overflow:'hidden' };

  return (
    <div className="space-y-4">
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'10px' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:700, color:'var(--text)' }}>Website MGM</h1>
          <p style={{ color:'var(--text3)', fontSize:'13px' }}>Kelola konten website mikalaglobalmedika.com</p>
        </div>
        <div style={{ display:'flex', gap:'8px' }}>
          <a href="https://mikalaglobalmedika.com" target="_blank" rel="noreferrer"
            style={{ display:'flex', alignItems:'center', gap:'6px', padding:'9px 16px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontSize:'13px', textDecoration:'none' }}>
            <Eye size={14}/>Preview Website
          </a>
          {['artikel','layanan','penunjang','galeri','testimoni'].includes(activeTab) && (
            <button onClick={() => { setShowForm(true); setEditItem(null); if (activeTab === 'testimoni') setFormTesti(TESTI_KOSONG); if (activeTab === 'layanan') { setFormLayanan({ nama:'', subjudul:'', deskripsi:'', deskripsi_panjang:'', gambar:'', icon:'', wa_link:'http://wa.me/6282114488878', urutan:'1', is_active:true, meta_title:'', meta_description:'' }); setLayananManfaat([]); setLayananTiers([]); } if (activeTab === 'penunjang') { setFormPenunjang({ nama:'', tipe:'', deskripsi:'', deskripsi_panjang:'', icon:'', gambar:'', wa_link:'http://wa.me/6282114488878', urutan:'1', is_active:true, meta_title:'', meta_description:'' }); setPenunjangManfaat([]); } }}
              style={{ display:'flex', alignItems:'center', gap:'6px', padding:'9px 16px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>
              <Plus size={15}/>Tambah {activeTab === 'artikel' ? 'Artikel' : activeTab === 'layanan' ? 'Layanan' : activeTab === 'penunjang' ? 'Penunjang' : activeTab === 'testimoni' ? 'Testimoni' : 'Foto'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              style={{ display:'flex', alignItems:'center', gap:'6px', padding:'8px 16px', borderRadius:'12px', fontSize:'13px', fontWeight:600, cursor:'pointer', background: activeTab===t.key?'linear-gradient(135deg, #2d7a5e, #d63a7a)':'var(--glass)', color: activeTab===t.key?'white':'var(--text2)', border: activeTab===t.key?'none':'1px solid var(--border)' }}>
              <Icon size={14}/>{t.label}
            </button>
          );
        })}
      </div>

      {/* TAB ARTIKEL */}
      {activeTab === 'artikel' && (
        <div style={cardStyle}>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'600px' }}>
              <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                {['Thumbnail','Judul','Kategori','Tanggal','Status','Aksi'].map(h => (
                  <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Memuat...</td></tr> :
                artikel.length === 0 ? <tr><td colSpan={6} style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Belum ada artikel</td></tr> :
                artikel.map((a: any) => (
                  <tr key={a.id} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ padding:'10px 16px' }}>
                      {a.thumbnail ? <img src={a.thumbnail} alt="" style={{ width:'60px', height:'40px', objectFit:'cover', borderRadius:'8px' }} /> : <div style={{ width:'60px', height:'40px', background:'var(--glass)', borderRadius:'8px' }} />}
                    </td>
                    <td style={{ padding:'10px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)', maxWidth:'200px' }}>
                      <div style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.judul}</div>
                      <div style={{ fontSize:'11px', color:'var(--text3)' }}>/{a.slug}</div>
                    </td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'var(--text2)' }}>{a.kategori||'-'}</td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'var(--text2)' }}>{a.created_at ? new Date(a.created_at).toLocaleDateString('id-ID') : '-'}</td>
                    <td style={{ padding:'10px 16px' }}>
                      <span style={{ background: a.status==='published'?'rgba(16,185,129,0.15)':a.status==='scheduled'?'rgba(59,130,246,0.15)':'rgba(245,158,11,0.15)', color: a.status==='published'?'#10b981':a.status==='scheduled'?'#3b82f6':'#f59e0b', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>
                        {a.status==='published'?'Publish':a.status==='scheduled'?'📅 Jadwal':'Draft'}
                      </span>
                    </td>
                    <td style={{ padding:'10px 16px' }}>
                      <div style={{ display:'flex', gap:'6px' }}>
                        <a href={`https://mikalaglobalmedika.com/artikel/${a.slug}`} target="_blank" rel="noreferrer"
                          style={{ padding:'5px 8px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'8px', color:'#3b82f6', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center', textDecoration:'none' }}>
                          <Eye size={12}/>
                        </a>
                        <button onClick={() => { setEditItem(a); setFormArtikel({judul:a.judul,slug:a.slug,excerpt:a.excerpt||'',konten:a.konten||'',thumbnail:a.thumbnail||'',thumbnail_caption:a.thumbnail_caption||'',kategori:a.kategori||'Artikel',status:a.status||'published',published_at:toWibInput(a.published_at)}); setShowForm(true); }}
                          style={{ padding:'5px 8px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'8px', color:'#f59e0b', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Edit2 size={12}/>
                        </button>
                        <button onClick={() => handleDelete('artikel', a.id)}
                          style={{ padding:'5px 8px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', color:'#ef4444', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Trash2 size={12}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Artikel */}
      {activeTab === 'artikel' && artikelLastPage > 1 && (
        <div style={{ padding:'16px 20px', borderTop:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'8px', background:'var(--glass)', borderRadius:'0 0 20px 20px' }}>
          <span style={{ fontSize:'12px', color:'var(--text3)' }}>Total {artikelTotal} artikel · Halaman {artikelPage}/{artikelLastPage}</span>
          <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
            <button disabled={artikelPage<=1} onClick={() => setArtikelPage(p=>p-1)}
              style={{ padding:'6px 12px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'8px', color:'var(--text2)', fontSize:'12px', cursor:artikelPage<=1?'not-allowed':'pointer', opacity:artikelPage<=1?0.5:1 }}>
              ← Prev
            </button>
            {Array.from({length:artikelLastPage},(_,i)=>i+1).map(p => (
              <button key={p} onClick={() => setArtikelPage(p)}
                style={{ width:'32px', height:'32px', borderRadius:'8px', border:'none', fontSize:'12px', fontWeight:600, cursor:'pointer',
                  background: p===artikelPage?'linear-gradient(135deg, #2d7a5e, #d63a7a)':'var(--glass)',
                  color: p===artikelPage?'white':'var(--text2)',
                  borderWidth:'1px', borderStyle:'solid', borderColor:'var(--border)' }}>
                {p}
              </button>
            ))}
            <button disabled={artikelPage>=artikelLastPage} onClick={() => setArtikelPage(p=>p+1)}
              style={{ padding:'6px 12px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'8px', color:'var(--text2)', fontSize:'12px', cursor:artikelPage>=artikelLastPage?'not-allowed':'pointer', opacity:artikelPage>=artikelLastPage?0.5:1 }}>
              Next →
            </button>
          </div>
        </div>
      )}

      {/* TAB LAYANAN */}
      {activeTab === 'layanan' && (
        <div style={cardStyle}>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'500px' }}>
              <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                {['Gambar','Nama','Urutan','Status','Aksi'].map(h => (
                  <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Memuat...</td></tr> :
                layanan.map((l: any) => (
                  <tr key={l.id} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ padding:'10px 16px' }}>
                      {l.gambar ? <img src={l.gambar} alt="" style={{ width:'60px', height:'40px', objectFit:'cover', borderRadius:'8px' }} /> : <div style={{ width:'60px', height:'40px', background:'var(--glass)', borderRadius:'8px' }} />}
                    </td>
                    <td style={{ padding:'10px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>{l.nama}</td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'var(--text2)' }}>{l.urutan}</td>
                    <td style={{ padding:'10px 16px' }}>
                      <span style={{ background: l.is_active?'rgba(16,185,129,0.15)':'rgba(239,68,68,0.15)', color: l.is_active?'#10b981':'#ef4444', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>
                        {l.is_active?'Aktif':'Nonaktif'}
                      </span>
                    </td>
                    <td style={{ padding:'10px 16px' }}>
                      <div style={{ display:'flex', gap:'6px' }}>
                        <button onClick={() => { setEditItem(l); setFormLayanan({nama:l.nama,subjudul:l.subjudul||'',deskripsi:l.deskripsi||'',deskripsi_panjang:l.deskripsi_panjang||'',gambar:l.gambar||'',icon:l.icon||'',wa_link:l.wa_link||'',urutan:String(l.urutan||1),is_active:l.is_active,meta_title:l.meta_title||'',meta_description:l.meta_description||''}); setLayananManfaat((() => { try { const p = typeof l.manfaat==='string'?JSON.parse(l.manfaat):l.manfaat; return Array.isArray(p)?p:[]; } catch { return []; } })()); setLayananTiers((() => { try { const p = typeof l.tier_data==='string'?JSON.parse(l.tier_data):l.tier_data; return Array.isArray(p)?p.map((t:any)=>({nama:t.nama||'',frekuensi:t.frekuensi||'',harga_bulanan:t.harga_bulanan||'',harga_harian:t.harga_harian||'',deskripsi:t.deskripsi||'',gambar:t.gambar||''})):[]; } catch { return []; } })()); setShowForm(true); }}
                          style={{ padding:'5px 8px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'8px', color:'#f59e0b', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Edit2 size={12}/>
                        </button>
                        <button onClick={() => handleDelete('layanan', l.id)}
                          style={{ padding:'5px 8px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', color:'#ef4444', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Trash2 size={12}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB PENUNJANG KESEHATAN */}
      {activeTab === 'penunjang' && (
        <div style={cardStyle}>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'560px' }}>
              <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                {['Gambar','Nama','Tipe','Urutan','Status','Aksi'].map(h => (
                  <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Memuat...</td></tr> :
                penunjang.length === 0 ? <tr><td colSpan={6} style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Belum ada data</td></tr> :
                penunjang.map((p: any) => (
                  <tr key={p.id} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ padding:'10px 16px' }}>
                      {p.gambar ? <img src={p.gambar} alt="" style={{ width:'60px', height:'40px', objectFit:'cover', borderRadius:'8px' }} /> : <div style={{ width:'60px', height:'40px', background:'var(--glass)', borderRadius:'8px' }} />}
                    </td>
                    <td style={{ padding:'10px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>{p.nama}</td>
                    <td style={{ padding:'10px 16px' }}>
                      {p.tipe ? <span style={{ background:'rgba(45,122,94,0.1)', color:'#2d7a5e', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>{p.tipe}</span> : <span style={{ color:'var(--text3)', fontSize:'12px' }}>-</span>}
                    </td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'var(--text2)' }}>{p.urutan}</td>
                    <td style={{ padding:'10px 16px' }}>
                      <span style={{ background: p.is_active?'rgba(16,185,129,0.15)':'rgba(239,68,68,0.15)', color: p.is_active?'#10b981':'#ef4444', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>
                        {p.is_active?'Aktif':'Nonaktif'}
                      </span>
                    </td>
                    <td style={{ padding:'10px 16px' }}>
                      <div style={{ display:'flex', gap:'6px' }}>
                        <button onClick={() => { setEditItem(p); setFormPenunjang({nama:p.nama,tipe:p.tipe||'',deskripsi:p.deskripsi||'',deskripsi_panjang:p.deskripsi_panjang||'',icon:p.icon||'',gambar:p.gambar||'',wa_link:p.wa_link||'',urutan:String(p.urutan||1),is_active:p.is_active,meta_title:p.meta_title||'',meta_description:p.meta_description||''}); let pm: string[] = []; try { const parsed = typeof p.manfaat === 'string' ? JSON.parse(p.manfaat) : p.manfaat; if (Array.isArray(parsed)) pm = parsed; } catch {} setPenunjangManfaat(pm); setShowForm(true); }}
                          style={{ padding:'5px 8px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'8px', color:'#f59e0b', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Edit2 size={12}/>
                        </button>
                        <button onClick={() => handleDelete('penunjang', p.id)}
                          style={{ padding:'5px 8px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', color:'#ef4444', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Trash2 size={12}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB GALERI */}
      {activeTab === 'galeri' && (
        <div>
          {loading ? <div style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Memuat...</div> : (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))', gap:'16px' }}>
              {galeri.map((g: any) => (
                <div key={g.id} style={{ background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'16px', overflow:'hidden' }}>
                  <div style={{ height:'150px', overflow:'hidden' }}>
                    <img src={g.url||g.thumbnail} alt={g.judul} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                  </div>
                  <div style={{ padding:'10px' }}>
                    <p style={{ fontSize:'12px', fontWeight:600, color:'var(--text)', margin:'0 0 6px' }}>{g.judul||'-'}</p>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:'11px', color:'var(--text3)' }}>{g.kategori||'-'}</span>
                      <button onClick={() => handleDelete('galeri', g.id)}
                        style={{ padding:'4px', background:'rgba(239,68,68,0.1)', border:'none', borderRadius:'6px', color:'#ef4444', cursor:'pointer', display:'flex' }}>
                        <Trash2 size={12}/>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {galeri.length === 0 && <div style={{ gridColumn:'1/-1', textAlign:'center', padding:'40px', color:'var(--text3)' }}>Belum ada foto galeri</div>}
            </div>
          )}
        </div>
      )}

      {/* TAB TESTIMONI */}
      {activeTab === 'testimoni' && (
        <div style={cardStyle}>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'500px' }}>
              <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>
                {['Nama','Layanan','Rating','Komentar','Status','Aksi'].map(h => (
                  <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase' }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} style={{ padding:'40px', textAlign:'center' }}>Memuat...</td></tr> :
                testimoni.length === 0 ? <tr><td colSpan={6} style={{ padding:'40px', textAlign:'center', color:'var(--text3)' }}>Belum ada testimoni</td></tr> :
                testimoni.map((t: any) => (
                  <tr key={t.id} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ padding:'10px 16px', fontSize:'13px', fontWeight:600, color:'var(--text)' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                        {t.foto ? <img src={t.foto} alt="" style={{ width:'28px', height:'28px', borderRadius:'50%', objectFit:'cover' }} />
                          : <div style={{ width:'28px', height:'28px', borderRadius:'50%', background:'linear-gradient(135deg,#0e92b3,#9c488b)', color:'white', fontSize:'12px', fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>{t.nama?.[0]?.toUpperCase()}</div>}
                        {t.nama}
                      </div>
                    </td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'var(--text2)' }}>{t.layanan||'-'}</td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'#f59e0b' }}>{'★'.repeat(t.rating||5)}</td>
                    <td style={{ padding:'10px 16px', fontSize:'12px', color:'var(--text2)', maxWidth:'200px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.komentar}</td>
                    <td style={{ padding:'10px 16px' }}>
                      <span style={{ background: t.status==='approved'?'rgba(16,185,129,0.15)':'rgba(245,158,11,0.15)', color: t.status==='approved'?'#10b981':'#f59e0b', borderRadius:'8px', padding:'3px 10px', fontSize:'11px', fontWeight:600 }}>
                        {t.status==='approved'?'Tampil di website':'Pending (belum tampil)'}
                      </span>
                    </td>
                    <td style={{ padding:'10px 16px' }}>
                      <div style={{ display:'flex', gap:'6px' }}>
                        {t.status !== 'approved' ? (
                          <button onClick={() => handleApproveTestimoni(t.id, 'approved')} title="Tampilkan di website"
                            style={{ padding:'5px 10px', background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'8px', color:'#10b981', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                            Approve
                          </button>
                        ) : (
                          <button onClick={() => handleApproveTestimoni(t.id, 'pending')} title="Sembunyikan dari website tanpa menghapus"
                            style={{ padding:'5px 10px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.25)', borderRadius:'8px', color:'#d97706', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                            Sembunyikan
                          </button>
                        )}
                        <button onClick={() => { setEditItem(t); setFormTesti({ nama:t.nama||'', layanan:t.layanan||'', rating:t.rating||5, komentar:t.komentar||'', foto:t.foto||'', status:t.status||'approved' }); setShowForm(true); }} title="Edit"
                          style={{ padding:'5px 8px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'8px', color:'#3b82f6', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Edit2 size={12}/>
                        </button>
                        <button onClick={() => handleDelete('testimoni', t.id)}
                          style={{ padding:'5px 8px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', color:'#ef4444', cursor:'pointer', display:'flex', alignItems:'center' }}>
                          <Trash2 size={12}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB SETTINGS */}
      {activeTab === 'linktree' && <LinktreeEditor onUpload={handleUpload} />}

      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px' }}>
            {[
              { key:'site_title', label:'Judul Website', type:'text' },
              { key:'site_description', label:'Deskripsi', type:'text' },
              { key:'hero_title', label:'Hero Title', type:'text' },
              { key:'hero_image', label:'Hero Image URL', type:'text' },
              { key:'wa_number', label:'No. WhatsApp', type:'text' },
              { key:'phone', label:'No. Telepon', type:'text' },
              { key:'email_cs', label:'Email CS', type:'text' },
              { key:'alamat', label:'Alamat', type:'text' },
              { key:'facebook', label:'Facebook URL', type:'text' },
              { key:'instagram', label:'Instagram URL', type:'text' },
              { key:'tiktok', label:'TikTok URL', type:'text' },
              { key:'youtube', label:'YouTube URL', type:'text' },
              { key:'stats_customer', label:'Jumlah Customer', type:'number' },
              { key:'stats_nakes', label:'Jumlah Nakes', type:'number' },
              { key:'stats_mitra', label:'Jumlah Mitra', type:'number' },
              { key:'video_title', label:'Judul Video Profil', type:'text' },
              { key:'video_url', label:'URL Video YouTube', type:'text' },
              { key:'google_ads_id', label:'Google Ads Conversion ID (AW-XXXXXXXXX)', type:'text' },
              { key:'google_ads_wa_label', label:'Label Konversi "Klik WhatsApp" (Google Ads > Tujuan > Konversi, bagian setelah AW-.../)', type:'text' },
              // FIX: sebelumnya cuma ada field Google Ads (AW-), padahal Google Tag Manager
              // (GTM-XXXXXXX) itu produk lain -- container terpisah buat pasang banyak tag
              // sekaligus (GA4, Meta Pixel, dll) tanpa edit kode tiap kali. Ditambah field baru
              // yg terpisah biar gak ketuker lagi kayak sebelumnya.
              { key:'gtm_id', label:'Google Tag Manager Container ID (GTM-XXXXXXX)', type:'text' },
              { key:'meta_pixel_id', label:'Meta Pixel ID (angka, dari Events Manager)', type:'text' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>{f.label}</label>
                <input type={f.type} value={formSettings[f.key]||''} onChange={e => setFormSettings((p: any) => ({...p,[f.key]:e.target.value}))} style={inp} />
              </div>
            ))}
          </div>
          <div>
            <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Hero Subtitle</label>
            <textarea value={formSettings.hero_subtitle||''} onChange={e => setFormSettings((p: any) => ({...p,hero_subtitle:e.target.value}))} style={{...inp, minHeight:'80px', resize:'vertical'}} />
          </div>

          {/* Hero Slides */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'12px' }}>
              <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700 }}>Hero Slider ({heroSlides.length} slide)</label>
              <button type="button" onClick={addHeroSlide} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                <Plus size={14} /> Tambah Slide
              </button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              {heroSlides.map((s, i) => (
                <div key={i} style={{ display:'flex', gap:'12px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', alignItems:'flex-start' }}>
                  <label style={{ width:'110px', height:'70px', flexShrink:0, borderRadius:'8px', overflow:'hidden', background:'var(--bg2)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', position:'relative' }}>
                    {s.image ? <img src={s.image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={18} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateHeroSlide(i, { image:url })); }} />
                  </label>
                  <div style={{ flex:1, display:'flex', flexDirection:'column', gap:'8px' }}>
                    <input placeholder="Judul slide" value={s.title} onChange={e => updateHeroSlide(i, { title:e.target.value })} style={inp} />
                    <input placeholder="Subtitle slide" value={s.subtitle} onChange={e => updateHeroSlide(i, { subtitle:e.target.value })} style={inp} />
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                    <button type="button" onClick={() => moveHeroSlide(i, -1)} disabled={i===0} style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'6px', width:'28px', height:'28px', cursor:'pointer', color:'var(--text)', opacity:i===0?0.4:1 }}>↑</button>
                    <button type="button" onClick={() => moveHeroSlide(i, 1)} disabled={i===heroSlides.length-1} style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'6px', width:'28px', height:'28px', cursor:'pointer', color:'var(--text)', opacity:i===heroSlides.length-1?0.4:1 }}>↓</button>
                    <button type="button" onClick={() => removeHeroSlide(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'28px', height:'28px', cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {heroSlides.length === 0 && (
                <p style={{ color:'var(--text2)', fontSize:'12px', margin:0 }}>Belum ada slide. Jika kosong, hero akan pakai Hero Title/Subtitle/Image di atas sebagai fallback.</p>
              )}
            </div>
          </div>

          {/* Short Profile */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700, display:'block', marginBottom:'12px' }}>Profil Singkat (section "Mengapa Kami")</label>
            <div style={{ marginBottom:'14px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Teks Profil</label>
              <textarea value={formSettings.profile_text||''} onChange={e => setFormSettings((p: any) => ({...p,profile_text:e.target.value}))} style={{...inp, minHeight:'80px', resize:'vertical'}} placeholder="Kami senantiasa mendengarkan keluhan Anda..." />
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Foto Profil ({profileImages.length})</label>
              <button type="button" onClick={addProfileImage} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                <Plus size={14} /> Tambah Foto
              </button>
            </div>
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap' }}>
              {profileImages.map((img, i) => (
                <div key={i} style={{ position:'relative' }}>
                  <label style={{ width:'100px', height:'70px', borderRadius:'8px', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                    {img ? <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateProfileImage(i, url)); }} />
                  </label>
                  <button type="button" onClick={() => removeProfileImage(i)} style={{ position:'absolute', top:'-6px', right:'-6px', background:'#dc2626', border:'none', borderRadius:'50%', width:'20px', height:'20px', cursor:'pointer', color:'white', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              {profileImages.length === 0 && (
                <p style={{ color:'var(--text2)', fontSize:'12px', margin:0 }}>Belum ada foto. Foto pertama jadi gambar utama, sisanya jadi thumbnail kecil di bawahnya.</p>
              )}
            </div>
          </div>

          {/* 6 Alasan */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'12px' }}>
              <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700 }}>6 Alasan Memilih Kami ({alasanList.length})</label>
              <button type="button" onClick={addAlasan} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                <Plus size={14} /> Tambah Alasan
              </button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              {alasanList.map((al, i) => (
                <div key={i} style={{ display:'flex', gap:'12px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', alignItems:'flex-start' }}>
                  <input placeholder="🏥" value={al.icon} onChange={e => updateAlasan(i, { icon:e.target.value })} style={{ ...inp, width:'56px', textAlign:'center', flexShrink:0 }} />
                  <div style={{ flex:1, display:'flex', flexDirection:'column', gap:'8px' }}>
                    <input placeholder="Judul alasan" value={al.judul} onChange={e => updateAlasan(i, { judul:e.target.value })} style={inp} />
                    <input placeholder="Deskripsi singkat" value={al.deskripsi} onChange={e => updateAlasan(i, { deskripsi:e.target.value })} style={inp} />
                    <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                      <input placeholder="URL gambar (opsional)" value={al.gambar||''} onChange={e => updateAlasan(i, { gambar:e.target.value })} style={inp} />
                      <label style={{ padding:'8px 12px', background:'rgba(45,122,94,0.1)', border:'1px solid rgba(45,122,94,0.2)', borderRadius:'8px', color:'#2d7a5e', fontSize:'11px', cursor:'pointer', fontWeight:600, display:'flex', alignItems:'center', gap:'4px', flexShrink:0 }}>
                        <Upload size={12}/>
                        <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if(e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateAlasan(i, { gambar:url })); }} />
                      </label>
                      {al.gambar && <img src={al.gambar} alt="" style={{ width:'32px', height:'32px', borderRadius:'6px', objectFit:'cover', flexShrink:0 }} />}
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                    <button type="button" onClick={() => moveAlasan(i, -1)} disabled={i===0} style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'6px', width:'28px', height:'28px', cursor:'pointer', color:'var(--text)', opacity:i===0?0.4:1 }}>↑</button>
                    <button type="button" onClick={() => moveAlasan(i, 1)} disabled={i===alasanList.length-1} style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'6px', width:'28px', height:'28px', cursor:'pointer', color:'var(--text)', opacity:i===alasanList.length-1?0.4:1 }}>↓</button>
                    <button type="button" onClick={() => removeAlasan(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'28px', height:'28px', cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {alasanList.length === 0 && (
                <p style={{ color:'var(--text2)', fontSize:'12px', margin:0 }}>Belum ada alasan. Jika kosong, section akan pakai 6 alasan default.</p>
              )}
            </div>
          </div>

          {/* Sertifikat */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700 }}>Sertifikat & Izin Resmi — Halaman Home ({sertifikatImages.length})</label>
              <button type="button" onClick={addSertifikatImage} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                <Plus size={14} /> Tambah Sertifikat
              </button>
            </div>
            <p style={{ color:'var(--text3)', fontSize:'11px', margin:'0 0 10px' }}>Ini khusus untuk section Legalitas di halaman <strong>Home</strong>. Untuk halaman <strong>/perusahaan</strong>, isi di tab "Perusahaan" → "Foto Dokumen Legalitas".</p>
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap' }}>
              {sertifikatImages.map((img, i) => (
                <div key={i} style={{ position:'relative' }}>
                  <label style={{ width:'110px', height:'140px', borderRadius:'8px', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                    {img ? <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateSertifikatImage(i, url)); }} />
                  </label>
                  <button type="button" onClick={() => removeSertifikatImage(i)} style={{ position:'absolute', top:'-6px', right:'-6px', background:'#dc2626', border:'none', borderRadius:'50%', width:'20px', height:'20px', cursor:'pointer', color:'white', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              {sertifikatImages.length === 0 && (
                <p style={{ color:'var(--text2)', fontSize:'12px', margin:0 }}>Belum ada sertifikat. Section akan otomatis tersembunyi jika kosong.</p>
              )}
            </div>
          </div>

          {/* Hero Halaman Layanan */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700 }}>Hero Halaman Layanan ({layananHeroImages.length})</label>
              <button type="button" onClick={addLayananHeroImage} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah Foto</button>
            </div>
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap' }}>
              {layananHeroImages.map((img, i) => (
                <div key={i} style={{ position:'relative' }}>
                  <label style={{ width:'100px', height:'70px', borderRadius:'8px', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                    {img ? <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateLayananHeroImage(i, url)); }} />
                  </label>
                  <button type="button" onClick={() => removeLayananHeroImage(i)} style={{ position:'absolute', top:'-6px', right:'-6px', background:'#dc2626', border:'none', borderRadius:'50%', width:'20px', height:'20px', cursor:'pointer', color:'white', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={12} /></button>
                </div>
              ))}
              {layananHeroImages.length === 0 && (
                <p style={{ color:'var(--text2)', fontSize:'12px', margin:0 }}>Belum ada foto. Kalau kosong, otomatis pakai foto layanan pertama.</p>
              )}
            </div>
          </div>

          {/* Sosial Media Footer */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'12px' }}>
              <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700 }}>Ikon Sosial Media di Footer ({footerSocialIcons.length})</label>
              <button type="button" onClick={addFooterSocial} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah Sosmed</button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              {footerSocialIcons.map((s, i) => (
                <div key={i} style={{ display:'flex', gap:'12px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px', alignItems:'center' }}>
                  <label style={{ width:'44px', height:'44px', borderRadius:'10px', overflow:'hidden', background:'var(--bg2)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0 }}>
                    {s.icon ? <img src={s.icon} alt="" style={{ width:'100%', height:'100%', objectFit:'contain' }} /> : <Upload size={14} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateFooterSocial(i, { icon:url })); }} />
                  </label>
                  <div style={{ flex:1, display:'flex', flexDirection:'column', gap:'8px' }}>
                    <input placeholder="Nama (mis. Instagram)" value={s.label} onChange={e => updateFooterSocial(i, { label:e.target.value })} style={inp} />
                    <input placeholder="URL profil/link" value={s.url} onChange={e => updateFooterSocial(i, { url:e.target.value })} style={inp} />
                  </div>
                  <button type="button" onClick={() => removeFooterSocial(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'32px', height:'32px', flexShrink:0, cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}><Trash2 size={14}/></button>
                </div>
              ))}
              {footerSocialIcons.length === 0 && (
                <p style={{ color:'var(--text2)', fontSize:'12px', margin:0 }}>Belum diisi. Jika kosong, footer pakai 5 ikon sosmed default (FB, IG, TikTok, YouTube, WA).</p>
              )}
            </div>
          </div>

          <button type="submit" disabled={saving} style={{ padding:'12px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'14px', cursor:'pointer', width:'fit-content', minWidth:'150px' }}>
            {saving ? 'Menyimpan...' : '💾 Simpan Settings'}
          </button>
        </form>
      )}

      {/* TAB PERUSAHAAN */}
      {activeTab === 'perusahaan' && (
        <form onSubmit={handleSaveSettings} style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
          <p style={{ color:'var(--text3)', fontSize:'12px', margin:0 }}>Kelola konten halaman /perusahaan (Tentang Kami). Galeri "Fasilitas dan Kegiatan" ambil otomatis dari semua foto di tab Galeri.</p>

          {/* Hero */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700, display:'block', marginBottom:'12px' }}>Hero</label>
            <div style={{ marginBottom:'12px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Judul Hero</label>
              <input value={formSettings.prsh_hero_title||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_hero_title:e.target.value}))} style={inp} placeholder="Layanan Kesehatan di Rumah yang Komprehensif..." />
            </div>
            <div style={{ marginBottom:'14px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Teks Hero</label>
              <textarea value={formSettings.prsh_hero_text||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_hero_text:e.target.value}))} style={{...inp, minHeight:'70px', resize:'vertical'}} />
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Foto Slide Hero ({prshHeroImages.length})</label>
              <button type="button" onClick={addPrshHeroImage} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah Foto</button>
            </div>
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap' }}>
              {prshHeroImages.map((img, i) => (
                <div key={i} style={{ position:'relative' }}>
                  <label style={{ width:'100px', height:'70px', borderRadius:'8px', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                    {img ? <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updatePrshHeroImage(i, url)); }} />
                  </label>
                  <button type="button" onClick={() => removePrshHeroImage(i)} style={{ position:'absolute', top:'-6px', right:'-6px', background:'#dc2626', border:'none', borderRadius:'50%', width:'20px', height:'20px', cursor:'pointer', color:'white', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={12} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Direktur / Pra-Kata */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700, display:'block', marginBottom:'12px' }}>Pra-Kata Direktur</label>
            <div style={{ display:'flex', gap:'16px', alignItems:'flex-start', marginBottom:'14px', flexWrap:'wrap' }}>
              <label style={{ width:'90px', height:'90px', flexShrink:0, borderRadius:'50%', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                {formSettings.prsh_direktur_foto ? <img src={formSettings.prsh_direktur_foto} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormSettings((p: any) => ({...p,prsh_direktur_foto:url}))); }} />
              </label>
              <div style={{ flex:1, minWidth:'200px', display:'flex', flexDirection:'column', gap:'8px' }}>
                <input placeholder="Nama Direktur" value={formSettings.prsh_direktur_nama||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_direktur_nama:e.target.value}))} style={inp} />
                <input placeholder="Jabatan" value={formSettings.prsh_direktur_jabatan||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_direktur_jabatan:e.target.value}))} style={inp} />
              </div>
            </div>
            <div style={{ marginBottom:'12px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Sambutan Singkat (tampil di halaman utama)</label>
              <textarea value={formSettings.prsh_direktur_sambutan||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_direktur_sambutan:e.target.value}))} style={{...inp, minHeight:'70px', resize:'vertical'}} />
            </div>
            <div>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Sambutan Lengkap (halaman /perusahaan/prakata, pisahkan paragraf dengan baris baru)</label>
              <textarea value={formSettings.prsh_direktur_sambutan_lengkap||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_direktur_sambutan_lengkap:e.target.value}))} style={{...inp, minHeight:'140px', resize:'vertical'}} />
            </div>
          </div>

          {/* Visi Misi */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700, display:'block', marginBottom:'12px' }}>Visi & Misi</label>
            <div style={{ marginBottom:'14px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Visi</label>
              <textarea value={formSettings.prsh_visi||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_visi:e.target.value}))} style={{...inp, minHeight:'70px', resize:'vertical'}} />
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Misi ({prshMisiList.length})</label>
              <button type="button" onClick={addPrshMisi} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah Misi</button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
              {prshMisiList.map((m, i) => (
                <div key={i} style={{ display:'flex', gap:'8px', alignItems:'flex-start' }}>
                  <textarea value={m} onChange={e => updatePrshMisi(i, e.target.value)} style={{...inp, minHeight:'50px', resize:'vertical', flex:1}} placeholder={`Poin misi ${i+1}`} />
                  <button type="button" onClick={() => removePrshMisi(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'30px', height:'30px', flexShrink:0, cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Legalitas */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700, display:'block', marginBottom:'12px' }}>Legalitas Perusahaan</label>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px,1fr))', gap:'10px', marginBottom:'14px' }}>
              <div><label style={{ color:'var(--text2)', fontSize:'11px', fontWeight:500, display:'block', marginBottom:'4px' }}>SK. Kemenkumham</label><input value={formSettings.prsh_legalitas_sk||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_legalitas_sk:e.target.value}))} style={inp} /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'11px', fontWeight:500, display:'block', marginBottom:'4px' }}>NIB</label><input value={formSettings.prsh_legalitas_nib||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_legalitas_nib:e.target.value}))} style={inp} /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'11px', fontWeight:500, display:'block', marginBottom:'4px' }}>Izin LPPRT</label><input value={formSettings.prsh_legalitas_izin||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_legalitas_izin:e.target.value}))} style={inp} /></div>
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Foto Dokumen Legalitas — Halaman /perusahaan ({prshLegalitasImages.length})</label>
              <button type="button" onClick={addPrshLegalitasImage} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah Foto</button>
            </div>
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap' }}>
              {prshLegalitasImages.map((img, i) => (
                <div key={i} style={{ position:'relative' }}>
                  <label style={{ width:'100px', height:'130px', borderRadius:'8px', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                    {img ? <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updatePrshLegalitasImage(i, url)); }} />
                  </label>
                  <button type="button" onClick={() => removePrshLegalitasImage(i)} style={{ position:'absolute', top:'-6px', right:'-6px', background:'#dc2626', border:'none', borderRadius:'50%', width:'20px', height:'20px', cursor:'pointer', color:'white', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={12} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Checklist "Ada Apa dengan MGM" */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'12px' }}>
              <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700 }}>Ada Apa dengan MGM (checklist, {prshChecklist.length})</label>
              <button type="button" onClick={addPrshChecklist} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah</button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px', marginBottom:'12px' }}>
              {prshChecklist.map((c, i) => (
                <div key={i} style={{ display:'flex', gap:'8px' }}>
                  <input value={c} onChange={e => updatePrshChecklist(i, e.target.value)} style={inp} placeholder={`Poin ${i+1}`} />
                  <button type="button" onClick={() => removePrshChecklist(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'36px', flexShrink:0, cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
            <div>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Gambar Samping (opsional)</label>
              <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                <input value={formSettings.prsh_checklist_image||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_checklist_image:e.target.value}))} style={inp} placeholder="https://..." />
                <label style={{ padding:'9px 14px', background:'rgba(45,122,94,0.1)', border:'1px solid rgba(45,122,94,0.2)', borderRadius:'10px', color:'#2d7a5e', fontSize:'12px', cursor:'pointer', fontWeight:600, display:'flex', alignItems:'center', gap:'4px', flexShrink:0 }}>
                  <Upload size={13}/>
                  <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if(e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormSettings((p: any) => ({...p,prsh_checklist_image:url}))); }} />
                </label>
                {formSettings.prsh_checklist_image && <img src={formSettings.prsh_checklist_image} alt="" style={{ width:'40px', height:'40px', borderRadius:'8px', objectFit:'cover', flexShrink:0 }} />}
              </div>
            </div>
          </div>

          {/* MGA & Loker */}
          <div style={{ ...cardStyle, padding:'16px' }}>
            <label style={{ color:'var(--text)', fontSize:'13px', fontWeight:700, display:'block', marginBottom:'12px' }}>Mikala Global Akademi & Loker</label>
            <div style={{ marginBottom:'12px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Teks Promo MGA</label>
              <textarea value={formSettings.prsh_mga_text||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_mga_text:e.target.value}))} style={{...inp, minHeight:'60px', resize:'vertical'}} />
            </div>
            <div style={{ marginBottom:'14px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Link "Baca Selengkapnya" (URL web MGA)</label>
              <input value={formSettings.prsh_mga_url||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_mga_url:e.target.value}))} style={inp} placeholder="https://mikalaglobalakademi.com" />
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Foto MGA ({prshMgaImages.length})</label>
              <button type="button" onClick={addPrshMgaImage} style={{ display:'flex', alignItems:'center', gap:'6px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', color:'var(--text)', fontSize:'12px', fontWeight:600, cursor:'pointer' }}><Plus size={14} /> Tambah Foto</button>
            </div>
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap', marginBottom:'16px' }}>
              {prshMgaImages.map((img, i) => (
                <div key={i} style={{ position:'relative' }}>
                  <label style={{ width:'100px', height:'70px', borderRadius:'8px', overflow:'hidden', background:'var(--bg)', border:'1px dashed var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                    {img ? <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Upload size={16} color="var(--text2)" />}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updatePrshMgaImage(i, url)); }} />
                  </label>
                  <button type="button" onClick={() => removePrshMgaImage(i)} style={{ position:'absolute', top:'-6px', right:'-6px', background:'#dc2626', border:'none', borderRadius:'50%', width:'20px', height:'20px', cursor:'pointer', color:'white', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={12} /></button>
                </div>
              ))}
            </div>

            <div style={{ marginBottom:'12px' }}>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Teks Ajakan Loker</label>
              <input value={formSettings.prsh_loker_text||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_loker_text:e.target.value}))} style={inp} placeholder="Minat bergabung? Stop Pengangguran!" />
            </div>
            <div>
              <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Link "Klik Daftar" (URL loker)</label>
              <input value={formSettings.prsh_loker_url||''} onChange={e => setFormSettings((p: any) => ({...p,prsh_loker_url:e.target.value}))} style={inp} placeholder="https://wa.me/6282114488878" />
            </div>
          </div>

          <button type="submit" disabled={saving} style={{ padding:'12px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'14px', cursor:'pointer', width:'fit-content', minWidth:'150px' }}>
            {saving ? 'Menyimpan...' : '💾 Simpan Perusahaan'}
          </button>
        </form>
      )}

      {/* Modal Form Artikel */}
      {showForm && activeTab === 'artikel' && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'600px', padding:'24px', maxHeight:'90vh', overflowY:'auto', margin:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>{editItem?'Edit':'Tambah'} Artikel</h2>
              <button onClick={() => { setShowForm(false); setEditItem(null); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSaveArtikel} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Judul *</label>
                <input required value={formArtikel.judul} onChange={e => setFormArtikel(p => ({...p,judul:e.target.value,slug:e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}))} style={inp} placeholder="Judul artikel" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Slug</label>
                <input value={formArtikel.slug} onChange={e => setFormArtikel(p => ({...p,slug:e.target.value}))} style={inp} placeholder="url-artikel" />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Thumbnail URL</label>
                <div style={{ display:'flex', gap:'8px' }}>
                  <input value={formArtikel.thumbnail} onChange={e => setFormArtikel(p => ({...p,thumbnail:e.target.value}))} style={inp} placeholder="https://..." />
                  <label style={{ padding:'9px 14px', background:'rgba(45,122,94,0.1)', border:'1px solid rgba(45,122,94,0.2)', borderRadius:'10px', color:'#2d7a5e', fontSize:'12px', cursor:'pointer', fontWeight:600, whiteSpace:'nowrap', display:'flex', alignItems:'center', gap:'4px' }}>
                    <Upload size={13}/>Upload
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if(e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormArtikel(p => ({...p,thumbnail:url}))); }} />
                  </label>
                </div>
                {formArtikel.thumbnail && <img src={formArtikel.thumbnail} alt="" style={{ width:'80px', height:'50px', objectFit:'cover', borderRadius:'8px', marginTop:'6px' }} />}
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Caption Gambar (sumber foto, opsional)</label>
                <input value={formArtikel.thumbnail_caption} onChange={e => setFormArtikel(p => ({...p,thumbnail_caption:e.target.value}))} style={inp} placeholder="Foto: dok. MGM" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Kategori</label>
                  <select value={formArtikel.kategori} onChange={e => setFormArtikel(p => ({...p,kategori:e.target.value}))} style={inp}>
                    {['Artikel Kesehatan','Berita Perusahaan','Tips Kesehatan','Tokoh Kesehatan','Pengembangan Diri'].map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Status</label>
                  <select value={formArtikel.status} onChange={e => setFormArtikel(p => ({...p,status:e.target.value}))} style={inp}>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tanggal Publish (jadwal)</label>
                <input type="datetime-local" value={formArtikel.published_at} onChange={e => setFormArtikel(p => ({...p,published_at:e.target.value}))} style={inp} />
                <p style={{ color:'var(--text3)', fontSize:'11px', margin:'4px 0 0' }}>Kosongkan = publish sekarang. Isi tanggal ke depan = dijadwalkan (auto-publish saat waktunya). Backdate juga bisa.</p>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Excerpt/Ringkasan</label>
                <textarea value={formArtikel.excerpt} onChange={e => setFormArtikel(p => ({...p,excerpt:e.target.value}))} style={{...inp, minHeight:'60px', resize:'vertical'}} placeholder="Ringkasan artikel..." />
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Konten artikel (toolbar: bold, italic, heading, list, link, gambar)</label>
                <RichEditor value={formArtikel.konten} onChange={(html) => setFormArtikel(p => ({...p,konten:html}))} />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={saving} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {saving ? 'Menyimpan...' : editItem ? 'Update Artikel' : 'Simpan Artikel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Layanan */}
      {showForm && activeTab === 'layanan' && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'480px', padding:'24px', maxHeight:'90vh', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>{editItem?'Edit':'Tambah'} Layanan</h2>
              <button onClick={() => { setShowForm(false); setEditItem(null); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSaveLayanan} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Nama Layanan *</label><input required value={formLayanan.nama} onChange={e => setFormLayanan(p => ({...p,nama:e.target.value}))} style={inp} /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Icon (emoji)</label><input value={formLayanan.icon} onChange={e => setFormLayanan(p => ({...p,icon:e.target.value}))} style={inp} placeholder="🏥" /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Sub Judul (opsional, tampil di bawah nama layanan)</label><input value={formLayanan.subjudul} onChange={e => setFormLayanan(p => ({...p,subjudul:e.target.value}))} style={inp} placeholder="Contoh: Perawat Pendamping • Perawat Lansia" /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Deskripsi Singkat (tampil di list & card)</label><textarea value={formLayanan.deskripsi} onChange={e => setFormLayanan(p => ({...p,deskripsi:e.target.value}))} style={{...inp, minHeight:'70px', resize:'vertical'}} /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Deskripsi Lengkap (halaman detail, pisahkan paragraf dengan baris baru)</label><textarea value={formLayanan.deskripsi_panjang} onChange={e => setFormLayanan(p => ({...p,deskripsi_panjang:e.target.value}))} style={{...inp, minHeight:'110px', resize:'vertical'}} /></div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Gambar URL</label>
                <div style={{ display:'flex', gap:'8px' }}>
                  <input value={formLayanan.gambar} onChange={e => setFormLayanan(p => ({...p,gambar:e.target.value}))} style={inp} placeholder="https://..." />
                  <label style={{ padding:'9px 14px', background:'rgba(45,122,94,0.1)', border:'1px solid rgba(45,122,94,0.2)', borderRadius:'10px', color:'#2d7a5e', fontSize:'12px', cursor:'pointer', fontWeight:600, display:'flex', alignItems:'center', gap:'4px' }}>
                    <Upload size={13}/>
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if(e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormLayanan(p => ({...p,gambar:url}))); }} />
                  </label>
                </div>
              </div>

              {/* Manfaat */}
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px' }}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Manfaat Layanan ({layananManfaat.length})</label>
                  <button type="button" onClick={addLayananManfaat} style={{ display:'flex', alignItems:'center', gap:'4px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'4px 10px', color:'var(--text)', fontSize:'11px', fontWeight:600, cursor:'pointer' }}><Plus size={12}/> Tambah</button>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                  {layananManfaat.map((m, i) => (
                    <div key={i} style={{ display:'flex', gap:'6px' }}>
                      <input value={m} onChange={e => updateLayananManfaat(i, e.target.value)} style={inp} placeholder={`Manfaat ${i+1}`} />
                      <button type="button" onClick={() => removeLayananManfaat(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'32px', flexShrink:0, cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}><Trash2 size={13}/></button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ border:'1px solid var(--border)', borderRadius:'12px', padding:'14px' }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Tier Harga (opsional, mis. Junior/Medium/Senior)</label>
                  <button type="button" onClick={addLayananTier} style={{ display:'flex', alignItems:'center', gap:'4px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'4px 10px', color:'var(--text)', fontSize:'11px', fontWeight:600, cursor:'pointer' }}><Plus size={12}/> Tambah Tier</button>
                </div>
                <p style={{ color:'var(--text3)', fontSize:'11px', margin:'0 0 10px' }}>Jika diisi, kartu tier akan tampil di halaman detail layanan lengkap dengan tombol Konsultasi WhatsApp per tier. Pilihan "Frekuensi" (Harian/Bulanan) menentukan jenis kontrak yang dipilih otomatis di Customer Care (kontrak 1.1 Bulanan / 1.2 Harian) — wajib dipilih agar kontrak & gaji mitra (per hari/per bulan) benar.</p>
                <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                  {layananTiers.map((t, i) => (
                    <div key={i} style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'10px', padding:'10px', display:'flex', flexDirection:'column', gap:'6px' }}>
                      <div style={{ display:'flex', gap:'6px' }}>
                        <input value={t.nama} onChange={e => updateLayananTier(i, 'nama', e.target.value)} style={{...inp, flex:2}} placeholder="Nama Tier (mis. Junior / Medium / Senior)" />
                        <select value={t.frekuensi} onChange={e => updateLayananTier(i, 'frekuensi', e.target.value)} style={{...inp, flex:1}}>
                          <option value="">-- Frekuensi --</option>
                          <option value="Harian">Harian</option>
                          <option value="Bulanan">Bulanan</option>
                        </select>
                        <button type="button" onClick={() => removeLayananTier(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'32px', flexShrink:0, cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}><Trash2 size={13}/></button>
                      </div>
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px' }}>
                        <input value={t.harga_bulanan} onChange={e => updateLayananTier(i, 'harga_bulanan', e.target.value)} style={inp} placeholder="Baris harga 1 (opsional, bebas format, mis. 'Bulanan: Rp 3jt')" />
                        <input value={t.harga_harian} onChange={e => updateLayananTier(i, 'harga_harian', e.target.value)} style={inp} placeholder="Baris harga 2 (opsional, bebas format, mis. 'Spesialis: Rp 650rb')" />
                      </div>
                      <textarea value={t.deskripsi} onChange={e => updateLayananTier(i, 'deskripsi', e.target.value)} style={{...inp, minHeight:'54px', resize:'vertical'}} placeholder="Deskripsi / kualifikasi tier ini" />
                      <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                        <label style={{ display:'flex', alignItems:'center', gap:'6px', padding:'7px 12px', background:'rgba(45,122,94,0.1)', border:'1px solid rgba(45,122,94,0.2)', borderRadius:'8px', color:'#2d7a5e', fontSize:'11px', fontWeight:600, cursor:'pointer', flexShrink:0 }}>
                          <Upload size={13}/>{t.gambar ? 'Ganti Gambar' : 'Upload Gambar'}
                          <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => updateLayananTier(i, 'gambar', url)); }} />
                        </label>
                        {t.gambar && <img src={t.gambar} alt="" style={{ width:'44px', height:'44px', objectFit:'cover', borderRadius:'8px' }} />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Link WhatsApp (kosongkan utk default)</label><input value={formLayanan.wa_link} onChange={e => setFormLayanan(p => ({...p,wa_link:e.target.value}))} style={inp} placeholder="https://wa.me/62..." /></div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Urutan</label><input type="number" value={formLayanan.urutan} onChange={e => setFormLayanan(p => ({...p,urutan:e.target.value}))} style={inp} /></div>
                <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Status</label>
                  <select value={formLayanan.is_active?'1':'0'} onChange={e => setFormLayanan(p => ({...p,is_active:e.target.value==='1'}))} style={inp}>
                    <option value="1">Aktif</option><option value="0">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div style={{ ...cardStyle, padding:'12px' }}>
                <label style={{ color:'var(--text)', fontSize:'12px', fontWeight:700, display:'block', marginBottom:'8px' }}>SEO (opsional)</label>
                <div style={{ marginBottom:'8px' }}><input value={formLayanan.meta_title} onChange={e => setFormLayanan(p => ({...p,meta_title:e.target.value}))} style={inp} placeholder="Meta title" /></div>
                <input value={formLayanan.meta_description} onChange={e => setFormLayanan(p => ({...p,meta_description:e.target.value}))} style={inp} placeholder="Meta description" />
              </div>

              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={saving} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Penunjang Kesehatan */}
      {showForm && activeTab === 'penunjang' && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'480px', padding:'24px', maxHeight:'90vh', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>{editItem?'Edit':'Tambah'} Penunjang Kesehatan</h2>
              <button onClick={() => { setShowForm(false); setEditItem(null); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSavePenunjang} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Nama *</label><input required value={formPenunjang.nama} onChange={e => setFormPenunjang(p => ({...p,nama:e.target.value}))} style={inp} placeholder="mis. Ambulan Standby" /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Tipe</label><input value={formPenunjang.tipe} onChange={e => setFormPenunjang(p => ({...p,tipe:e.target.value}))} style={inp} placeholder="mis. Transportasi Medis" /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Icon (emoji)</label><input value={formPenunjang.icon} onChange={e => setFormPenunjang(p => ({...p,icon:e.target.value}))} style={inp} placeholder="🩺" /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Deskripsi Singkat (tampil di list & card)</label><textarea value={formPenunjang.deskripsi} onChange={e => setFormPenunjang(p => ({...p,deskripsi:e.target.value}))} style={{...inp, minHeight:'70px', resize:'vertical'}} /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Deskripsi Lengkap (halaman detail, pisahkan paragraf dengan baris baru)</label><textarea value={formPenunjang.deskripsi_panjang} onChange={e => setFormPenunjang(p => ({...p,deskripsi_panjang:e.target.value}))} style={{...inp, minHeight:'100px', resize:'vertical'}} /></div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Gambar URL</label>
                <div style={{ display:'flex', gap:'8px' }}>
                  <input value={formPenunjang.gambar} onChange={e => setFormPenunjang(p => ({...p,gambar:e.target.value}))} style={inp} placeholder="https://..." />
                  <label style={{ padding:'9px 14px', background:'rgba(45,122,94,0.1)', border:'1px solid rgba(45,122,94,0.2)', borderRadius:'10px', color:'#2d7a5e', fontSize:'12px', cursor:'pointer', fontWeight:600, display:'flex', alignItems:'center', gap:'4px' }}>
                    <Upload size={13}/>
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if(e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormPenunjang(p => ({...p,gambar:url}))); }} />
                  </label>
                </div>
              </div>

              <div>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
                  <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500 }}>Manfaat ({penunjangManfaat.length})</label>
                  <button type="button" onClick={addPenunjangManfaat} style={{ display:'flex', alignItems:'center', gap:'4px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'4px 10px', color:'var(--text)', fontSize:'11px', fontWeight:600, cursor:'pointer' }}><Plus size={12}/> Tambah</button>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                  {penunjangManfaat.map((m, i) => (
                    <div key={i} style={{ display:'flex', gap:'6px' }}>
                      <input value={m} onChange={e => updatePenunjangManfaat(i, e.target.value)} style={inp} placeholder={`Manfaat ${i+1}`} />
                      <button type="button" onClick={() => removePenunjangManfaat(i)} style={{ background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:'6px', width:'32px', flexShrink:0, cursor:'pointer', color:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}><Trash2 size={13}/></button>
                    </div>
                  ))}
                </div>
              </div>

              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Link WhatsApp (kosongkan utk default)</label><input value={formPenunjang.wa_link} onChange={e => setFormPenunjang(p => ({...p,wa_link:e.target.value}))} style={inp} placeholder="https://wa.me/62..." /></div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Urutan</label><input type="number" value={formPenunjang.urutan} onChange={e => setFormPenunjang(p => ({...p,urutan:e.target.value}))} style={inp} /></div>
                <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Status</label>
                  <select value={formPenunjang.is_active?'1':'0'} onChange={e => setFormPenunjang(p => ({...p,is_active:e.target.value==='1'}))} style={inp}>
                    <option value="1">Aktif</option><option value="0">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'12px', padding:'12px' }}>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:600, display:'block', marginBottom:'8px' }}>SEO (opsional)</label>
                <div style={{ marginBottom:'8px' }}><input value={formPenunjang.meta_title} onChange={e => setFormPenunjang(p => ({...p,meta_title:e.target.value}))} style={inp} placeholder="Meta title" /></div>
                <input value={formPenunjang.meta_description} onChange={e => setFormPenunjang(p => ({...p,meta_description:e.target.value}))} style={inp} placeholder="Meta description" />
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={saving} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer' }}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Testimoni (tambah / edit) */}
      {showForm && activeTab === 'testimoni' && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', overflowY:'auto' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'460px', padding:'24px', maxHeight:'92vh', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>{editItem ? 'Edit Testimoni' : 'Tambah Testimoni'}</h2>
              <button onClick={() => { setShowForm(false); setEditItem(null); }} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSaveTestimoni} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Nama *</label><input required maxLength={100} value={formTesti.nama} onChange={e => setFormTesti((p: any) => ({...p, nama:e.target.value}))} style={inp} placeholder="Contoh: Ibu Kartika" /></div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Layanan</label>
                <input list="testi-layanan" maxLength={100} value={formTesti.layanan} onChange={e => setFormTesti((p: any) => ({...p, layanan:e.target.value}))} style={inp} placeholder="Contoh: Caregiver" />
                <datalist id="testi-layanan">{layanan.map((l: any) => <option key={l.id} value={l.nama} />)}</datalist>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Rating</label>
                <div style={{ display:'flex', gap:'6px' }}>
                  {[1,2,3,4,5].map(n => (
                    <button type="button" key={n} onClick={() => setFormTesti((p: any) => ({...p, rating:n}))}
                      style={{ width:'36px', height:'36px', borderRadius:'10px', border:'1px solid var(--border)', background: n <= formTesti.rating ? 'rgba(245,158,11,0.18)' : 'var(--glass)', color: n <= formTesti.rating ? '#f59e0b' : 'var(--text3)', fontSize:'18px', cursor:'pointer' }}>★</button>
                  ))}
                </div>
              </div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Komentar *</label><textarea required maxLength={1000} value={formTesti.komentar} onChange={e => setFormTesti((p: any) => ({...p, komentar:e.target.value}))} style={{...inp, minHeight:'90px', resize:'vertical'}} /></div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Foto (opsional)</label>
                <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                  {formTesti.foto && <img src={formTesti.foto} alt="" style={{ width:'44px', height:'44px', borderRadius:'50%', objectFit:'cover' }} />}
                  <label style={{ display:'flex', alignItems:'center', gap:'6px', padding:'8px 12px', background:'var(--glass)', border:'1px dashed var(--border)', borderRadius:'10px', color:'var(--text2)', fontSize:'12px', cursor:'pointer' }}>
                    <Upload size={14}/>{formTesti.foto ? 'Ganti foto' : 'Upload foto'}
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormTesti((p: any) => ({...p, foto:url}))); }} />
                  </label>
                  {formTesti.foto && <button type="button" onClick={() => setFormTesti((p: any) => ({...p, foto:''}))} style={{ background:'none', border:'none', color:'#ef4444', fontSize:'12px', cursor:'pointer' }}>Hapus foto</button>}
                </div>
                <p style={{ fontSize:'11px', color:'var(--text3)', marginTop:'4px' }}>Tanpa foto, kartu menampilkan huruf awal nama.</p>
              </div>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Status</label>
                <select value={formTesti.status} onChange={e => setFormTesti((p: any) => ({...p, status:e.target.value}))} style={inp}>
                  <option value="approved">Tampil di website</option>
                  <option value="pending">Pending (belum tampil)</option>
                </select>
              </div>
              <div style={{ display:'flex', gap:'10px', marginTop:'4px' }}>
                <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={saving} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer', opacity: saving ? 0.6 : 1 }}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Galeri */}
      {showForm && activeTab === 'galeri' && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.75)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
          <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'24px', width:'100%', maxWidth:'440px', padding:'24px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ fontSize:'17px', fontWeight:700, color:'var(--text)' }}>Tambah Foto Galeri</h2>
              <button onClick={() => setShowForm(false)} style={{ background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'10px', padding:'7px', cursor:'pointer', color:'var(--text2)', display:'flex' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSaveGaleri} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Upload Foto *</label>
                <label style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', padding:'20px', background:'rgba(45,122,94,0.05)', border:'2px dashed rgba(45,122,94,0.3)', borderRadius:'12px', cursor:'pointer', color:'#2d7a5e', fontWeight:600, fontSize:'13px' }}>
                  <Upload size={18}/>{formGaleri.url ? '✓ Foto terupload — Ganti?' : 'Klik untuk upload foto'}
                  <input type="file" accept="image/*" style={{ display:'none' }} onChange={e => { if(e.target.files?.[0]) handleUpload(e.target.files[0], (url) => setFormGaleri(p => ({...p,url}))); }} />
                </label>
                {formGaleri.url && <img src={formGaleri.url} alt="" style={{ width:'100%', height:'150px', objectFit:'cover', borderRadius:'10px', marginTop:'8px' }} />}
              </div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Judul</label><input value={formGaleri.judul} onChange={e => setFormGaleri(p => ({...p,judul:e.target.value}))} style={inp} /></div>
              <div><label style={{ color:'var(--text2)', fontSize:'12px', fontWeight:500, display:'block', marginBottom:'5px' }}>Kategori *</label>
                <select value={formGaleri.kategori} onChange={e => setFormGaleri(p => ({...p,kategori:e.target.value}))} style={inp} required>
                  <option value="">-- Pilih --</option>
                  {['Tim','Layanan','Event','Fasilitas','Peralatan'].map(k => <option key={k} value={k}>{k}</option>)}
                </select>
                <p style={{ color:'var(--text3)', fontSize:'11px', margin:'5px 0 0' }}>Semua foto galeri tampil di section "Galeri Fasilitas dan Kegiatan" pada halaman /perusahaan.</p>
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => setShowForm(false)} style={{ flex:1, padding:'10px', background:'var(--glass)', border:'1px solid var(--border)', borderRadius:'12px', color:'var(--text2)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}>Batal</button>
                <button type="submit" disabled={saving||!formGaleri.url} style={{ flex:2, padding:'10px', background:'linear-gradient(135deg, #2d7a5e, #d63a7a)', border:'none', borderRadius:'12px', color:'white', fontWeight:700, fontSize:'13px', cursor:'pointer', opacity:formGaleri.url?1:0.6 }}>
                  {saving ? 'Menyimpan...' : 'Simpan Foto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
