import { useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { api, ask } from './_ui';

function blank() {
  return { kick: '', h: 'Nauja skaidrė', s: '', img: '', video: '', imgPos: '50% center', thumbPos: '50% center' };
}

export function Landing({ state, reload, say }) {
  const [slides, setSlides] = useState(() => (state.landing || []).map((s) => ({ ...s })));
  const [busy, setBusy] = useState('');
  const [saving, setSaving] = useState(false);

  const upd = (i, k, v) => setSlides((a) => a.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const move = (i, d) => setSlides((a) => {
    const j = i + d; if (j < 0 || j >= a.length) return a;
    const b = a.slice(); [b[i], b[j]] = [b[j], b[i]]; return b;
  });
  const del = async (i) => { if (await ask('Pašalinti šią skaidrę?', { ok: 'Pašalinti', danger: true })) setSlides((a) => a.filter((_, j) => j !== i)); };
  const add = () => setSlides((a) => [...a, blank()]);

  async function pick(i, kind) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = kind === 'video' ? 'video/mp4,video/quicktime,video/webm' : 'image/jpeg,image/png,image/webp';
    inp.onchange = async () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      try {
        setBusy(`Keliama: ${file.name}…`);
        const b = await upload('landing/' + Date.now() + '_' + file.name.replace(/[^a-zA-Z0-9._-]+/g, '_'), file, { access: 'public', handleUploadUrl: '/api/admin/upload', multipart: file.size > 20 * 1024 * 1024 });
        upd(i, kind === 'video' ? 'video' : 'img', b.url);
        say('Įkelta.');
      } catch (e) { say('Nepavyko įkelti: ' + e.message); }
      setBusy('');
    };
    inp.click();
  }

  async function save() {
    setSaving(true);
    try { await api('landing', { body: { slides } }); await reload(); say('Landing išsaugotas – svetainė atsinaujins per kelias sekundes.'); }
    catch (e) { say(e.message); }
    setSaving(false);
  }

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div>
          <h1>Landing turinys</h1>
          <p className="sub" style={{ margin: 0 }}>Kiekvienos skaidrės tekstas, nuotrauka ir (nebūtinai) video.</p>
        </div>
        <div className="spacer" style={{ flex: 1 }} />
        {busy && <span className="t2">{busy}</span>}
        <button className="btn pri" onClick={save} disabled={saving || !!busy}>{saving ? 'Saugoma…' : 'Išsaugoti'}</button>
      </div>

      <div className="grid" style={{ marginTop: 16 }}>
        {slides.map((sl, i) => (
          <div className="card" key={i} style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <strong>Skaidrė {i + 1}</strong>
              <div className="spacer" style={{ flex: 1 }} />
              <button className="pill" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button className="pill" onClick={() => move(i, 1)} disabled={i === slides.length - 1}>↓</button>
              <button className="pill" onClick={() => del(i)} style={{ color: 'var(--bad)' }}>Pašalinti</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
              <div className="form" style={{ gridTemplateColumns: '1fr' }}>
                <label>Eyebrow (viršutinė eilutė)<input value={sl.kick} onChange={(e) => upd(i, 'kick', e.target.value)} /></label>
                <label>Antraštė<input value={sl.h} onChange={(e) => upd(i, 'h', e.target.value)} /></label>
                <label>Potekstė<textarea rows={2} value={sl.s} onChange={(e) => upd(i, 's', e.target.value)} /></label>
                <label>Vaizdo pozicija (pvz. „58% center“)<input value={sl.imgPos} onChange={(e) => upd(i, 'imgPos', e.target.value)} /></label>
              </div>

              <div style={{ display: 'grid', gap: 12 }}>
                <div>
                  <div className="t2" style={{ marginBottom: 6 }}>Nuotrauka (poster / fonas)</div>
                  <div className="thumb" style={{ height: 90, borderRadius: 10, overflow: 'hidden', background: '#000' }}>
                    {sl.img ? <img src={sl.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="t2">nėra</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <button className="pill on" onClick={() => pick(i, 'image')}>Įkelti</button>
                    {sl.img && <button className="pill" onClick={() => upd(i, 'img', '')}>Išvalyti</button>}
                  </div>
                  <input className="mini" value={sl.img} placeholder="arba įklijuok URL" onChange={(e) => upd(i, 'img', e.target.value)} style={{ width: '100%', marginTop: 6, fontSize: 12 }} />
                </div>

                <div>
                  <div className="t2" style={{ marginBottom: 6 }}>Video (nebūtina – tuščia = statinė nuotrauka)</div>
                  <div className="thumb" style={{ height: 90, borderRadius: 10, overflow: 'hidden', background: '#000' }}>
                    {sl.video ? <video src={sl.video + '#t=0.5'} muted preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="t2">nėra</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <button className="pill on" onClick={() => pick(i, 'video')}>Įkelti</button>
                    {sl.video && <button className="pill" onClick={() => upd(i, 'video', '')}>Pašalinti video</button>}
                  </div>
                  <input className="mini" value={sl.video} placeholder="arba įklijuok URL" onChange={(e) => upd(i, 'video', e.target.value)} style={{ width: '100%', marginTop: 6, fontSize: 12 }} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button className="btn ghost" onClick={add}>+ Pridėti skaidrę</button>
        <div className="spacer" style={{ flex: 1 }} />
        <button className="btn pri" onClick={save} disabled={saving || !!busy}>{saving ? 'Saugoma…' : 'Išsaugoti'}</button>
      </div>
    </>
  );
}
