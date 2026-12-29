'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ChevronDown, ChevronRight, GraduationCap } from 'lucide-react';
import { apiClient } from '@mikala/lib';

// Kode kadang ditulis "IV." / " iv" (sama dgn TrainingMateri::normKode di API)
const norm = (k: any) => String(k || '').trim().replace(/\.+$/, '').trim().toUpperCase();
/** Daftar rata -> materi besar + semua poin di bawahnya (sama dgn apps Mitra Android). */
function kelompokkan(items: any[]): { m: any; sub: any[] }[] {
  const byKode = new Map(items.map(m => [norm(m.kode), m]));
  const akar = (m: any) => {
    for (let i = 0; i < 5; i++) { const p = norm(m.parent_kode) && byKode.get(norm(m.parent_kode)); if (!p || p === m) break; m = p; }
    return m;
  };
  return items.filter(m => akar(m) === m).map(m => ({ m, sub: items.filter(x => x !== m && !x.is_induk && akar(x) === m) }));
}

export default function PelatihanPage() {
  const [data, setData]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [openKat, setOpenKat] = useState<string[]>([]);
  const [bukaSub, setBukaSub] = useState<number | null>(null);

  useEffect(() => {
    apiClient.get('/mitra/pelatihan-saya')
      .then((r: any) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const kat_color: Record<string,string> = { 'Dasar':'#7c3aed', 'PHC':'#0ea5e9' };
  const kat_emoji: Record<string,string> = { 'Dasar':'📚', 'PHC':'🏥' };

  const ikon = (m: any, size: number) => m.checked
    ? <CheckCircle2 size={size} aria-label="Selesai" style={{ color:'#10b981', flexShrink:0, marginTop:'1px' }}/>
    : <Circle size={size} aria-label="Belum" style={{ color:'var(--text3)', flexShrink:0, marginTop:'1px', opacity:0.4 }}/>;
  const detail = (m: any) => m.checked && (
    <p style={{ fontSize:'11px', color:'var(--text3)', marginTop:'2px' }}>
      {m.tanggal_dapat ? new Date(m.tanggal_dapat).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}) : '-'}
      {m.pengajar && ` · ${m.pengajar}`}
      {m.rating > 0 && <span style={{ color:'#fbbf24', fontWeight:700 }}> ★ {Number(m.rating).toFixed(1)}</span>}
    </p>
  );

  if (loading) return (
    <div style={{ minHeight:'60vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <GraduationCap size={40} style={{ color:'var(--purple-light)', opacity:0.4 }}/>
    </div>
  );

  // Belum ada data sama sekali
  if (!data?.total) return (
    <div style={{ padding:'20px', textAlign:'center', paddingBottom:'80px' }}>
      <GraduationCap size={48} style={{ color:'var(--purple-light)', margin:'0 auto 14px', display:'block', opacity:0.3 }}/>
      <p style={{ color:'var(--text)', fontWeight:600 }}>Belum ada data pelatihan</p>
      <p style={{ color:'var(--text3)', fontSize:'13px', marginTop:'6px' }}>
        Trainer akan menginput progress materi Anda setelah sesi pelatihan
      </p>
    </div>
  );

  return (
    <div style={{ padding:'16px', paddingBottom:'80px', maxWidth:'500px', margin:'0 auto' }}>
      <div style={{ marginBottom:'20px' }}>
        <h1 style={{ fontSize:'20px', fontWeight:800, color:'var(--text)' }}>Pelatihan Saya</h1>
        <p style={{ color:'var(--text3)', fontSize:'13px' }}>Progress materi yang sudah didapatkan</p>
      </div>

      {/* Overall progress */}
      <div style={{ background:'linear-gradient(135deg,rgba(124,58,237,0.15),rgba(79,70,229,0.1))', border:'1px solid rgba(124,58,237,0.2)', borderRadius:'20px', padding:'20px', marginBottom:'16px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px' }}>
          <div>
            <p style={{ fontSize:'13px', color:'var(--text3)' }}>Total Progress</p>
            <p style={{ fontSize:'28px', fontWeight:800, color:'var(--text)', lineHeight:1.1 }}>{data.persen}%</p>
            <p style={{ fontSize:'12px', color:'var(--text3)', marginTop:'2px' }}>{data.selesai} dari {data.total} poin penilaian selesai</p>
          </div>
          <div style={{ width:'72px', height:'72px', borderRadius:'50%', background:'rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', border:`3px solid ${data.persen===100?'#10b981':'rgba(124,58,237,0.4)'}` }}>
            <span style={{ fontSize:'20px', fontWeight:800, color: data.persen===100?'#10b981':'var(--purple-light)' }}>{data.persen}</span>
            <span style={{ fontSize:'10px', color:'var(--text3)' }}>%</span>
          </div>
        </div>
        <div style={{ height:'8px', background:'rgba(255,255,255,0.08)', borderRadius:'99px', overflow:'hidden' }}>
          <div style={{ height:'100%', borderRadius:'99px', width:`${data.persen}%`, background: data.persen===100?'linear-gradient(90deg,#10b981,#34d399)':'linear-gradient(90deg,#7c3aed,#4f46e5)', transition:'width 0.8s' }}/>
        </div>
      </div>

      {/* Info */}
      <div style={{ background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'12px', padding:'12px 14px', fontSize:'12px', color:'#3b82f6', marginBottom:'16px' }}>
        ℹ️ Materi diceklis oleh Divisi Training Center setelah sesi selesai.
      </div>

      {/* Progress per kategori — tampil hanya jika ada materinya */}
      {data.by_kategori?.length > 0 && (
        <>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'16px' }}>
            {data.by_kategori.map((k: any) => (
              <div key={k.kategori} style={{ background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'14px', padding:'14px' }}>
                <p style={{ fontSize:'13px', marginBottom:'2px' }}>{kat_emoji[k.kategori]||'📖'} <strong style={{ color:kat_color[k.kategori]||'var(--text)' }}>{k.kategori}</strong></p>
                <p style={{ fontSize:'20px', fontWeight:800, color:'var(--text)' }}>{k.persen}%</p>
                <p style={{ fontSize:'11px', color:'var(--text3)' }}>{k.selesai}/{k.total} poin</p>{k.rating_rata > 0 && (<p style={{ fontSize:'11px', color:'#fbbf24', fontWeight:700, marginTop:'2px' }}>&#9733; {Number(k.rating_rata).toFixed(1)}/5.0</p>)}
                <div style={{ height:'4px', background:'rgba(255,255,255,0.08)', borderRadius:'99px', marginTop:'8px' }}>
                  <div style={{ height:'100%', borderRadius:'99px', width:`${k.persen}%`, background:kat_color[k.kategori]||'#7c3aed' }}/>
                </div>
              </div>
            ))}
          </div>

          {/* Detail per kategori */}
          {data.by_kategori.map((k: any) => {
            const besar = kelompokkan(k.materi || []);
            return (
            <div key={k.kategori} style={{ background:'var(--glass)', border:'1px solid var(--glass-border)', borderRadius:'16px', overflow:'hidden', marginBottom:'12px' }}>
              <button aria-expanded={openKat.includes(k.kategori)} onClick={() => setOpenKat(prev => prev.includes(k.kategori)?prev.filter((x:string)=>x!==k.kategori):[...prev,k.kategori])}
                style={{ width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 16px', background:'transparent', border:'none', cursor:'pointer' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                  <span style={{ fontSize:'14px' }}>{kat_emoji[k.kategori]||'📖'}</span>
                  <span style={{ fontSize:'13px', fontWeight:700, color:kat_color[k.kategori]||'var(--text)' }}>Materi {k.kategori}</span>
                  <span style={{ fontSize:'11px', color:'var(--text3)', background:'var(--bg)', padding:'2px 8px', borderRadius:'99px' }}>{besar.filter(b => b.m.checked).length}/{besar.length} materi</span>
                </div>
                {openKat.includes(k.kategori) ? <ChevronDown size={16} style={{ color:'var(--text3)' }}/> : <ChevronRight size={16} style={{ color:'var(--text3)' }}/>}
              </button>
              {openKat.includes(k.kategori) && (
                <div style={{ borderTop:'1px solid var(--border)' }}>
                  {besar.map(({ m, sub }) => {
                    const buka = bukaSub === m.id;
                    return (
                      <div key={m.id} style={{ borderBottom:'1px solid var(--border)', background: m.checked?'rgba(16,185,129,0.04)':'transparent' }}>
                        <button disabled={!sub.length} aria-expanded={sub.length ? buka : undefined} onClick={() => setBukaSub(buka ? null : m.id)}
                          style={{ width:'100%', display:'flex', alignItems:'flex-start', gap:'10px', padding:'12px 16px', background:'transparent', border:'none', textAlign:'left', cursor: sub.length?'pointer':'default' }}>
                          {ikon(m, 18)}
                          <div style={{ flex:1 }}>
                            <p style={{ fontSize:'13px', fontWeight:600, color:'var(--text)', lineHeight:'1.4' }}>{m.nama}</p>
                            {sub.length > 0
                              ? <p style={{ fontSize:'11px', color:'var(--text3)', marginTop:'2px' }}>{sub.filter(x => x.checked).length}/{sub.length} sub materi selesai</p>
                              : detail(m)}
                          </div>
                          {sub.length > 0 && (buka ? <ChevronDown size={14} style={{ color:'var(--text3)', marginTop:'2px' }}/> : <ChevronRight size={14} style={{ color:'var(--text3)', marginTop:'2px' }}/>)}
                        </button>
                        {buka && sub.map(x => (
                          <div key={x.id} style={{ display:'flex', alignItems:'flex-start', gap:'10px', padding:'0 16px 12px 44px' }}>
                            {ikon(x, 15)}
                            <div style={{ flex:1 }}>
                              <p style={{ fontSize:'12px', color:'var(--text2)', lineHeight:'1.4' }}>{x.nama}</p>
                              {detail(x)}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            );
          })}
        </>
      )}
    </div>
  );
}
