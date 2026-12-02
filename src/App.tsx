import { useCallback, useEffect, useState } from 'react'
import { Activity, Bell, CalendarDays, CircleAlert, Crosshair, ExternalLink, LockKeyhole, RefreshCw, ShieldCheck, Wifi, WifiOff } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8787'
type Source = { source:string; connected:boolean; url:string; lastError:string|null; lastSnapshotAt:string|null; rowCount:number; authenticated:boolean }
type Snapshot = { source:string; observedAt:string; rowCount:number; rows:Array<{rawOdds:string;odds:number;selection:string;eventText:string;marketText:string; suspended:boolean}>; verified:boolean; note:string }
type Opportunity = { event:unknown; opportunity:{ guaranteedRoiPercent:number; allocations:Array<{bookmaker:string;selection:string;odds:number;stakePerUnit:number}>; payoutByState:Record<string,number> } }

export default function App() {
  const [sources,setSources] = useState<Source[]>([])
  const [snapshots,setSnapshots] = useState<Snapshot[]>([])
  const [opportunities,setOpportunities] = useState<Opportunity[]>([])
  const [errors,setErrors] = useState<Record<string,string|null>>({})
  const [busy,setBusy] = useState('')
  const [message,setMessage] = useState('Backend ilə əlaqə gözlənilir')
  const [lastScan,setLastScan] = useState<string|null>(null)
  const [apiToken,setApiToken] = useState(()=>sessionStorage.getItem('orhanscan-token') || '')
  const authHeaders = (): Record<string, string> => apiToken ? { Authorization: 'Bearer '+apiToken } : {}

  const load = useCallback(async () => {
    try {
      const [s,o,p] = await Promise.all([fetch(API+'/api/sources'),fetch(API+'/api/odds'),fetch(API+'/api/opportunities')])
      if(!s.ok || !o.ok) throw new Error('Backend cavab vermədi')
      setSources(await s.json())
      const data = await o.json()
      setSnapshots(data.sources || [])
      setErrors(data.errors || {})
      if(p.ok) setOpportunities((await p.json()).opportunities || [])
      setMessage('Backend bağlantısı aktivdir')
    } catch(e) { setMessage(e instanceof Error ? e.message : 'Backend əlçatan deyil') }
  },[])

  useEffect(() => { load(); const t=setInterval(load,10000); return ()=>clearInterval(t) },[load])

  async function connect(id:string) {
    setBusy(id)
    try {
      const r=await fetch(API+'/api/sources/'+id+'/connect',{method:'POST',headers:authHeaders()})
      const data=await r.json()
      if(!r.ok) throw new Error(data.error || 'Bağlantı alınmadı')
      setMessage(data.message || 'Mənbə qoşuldu')
      await load()
    } catch(e) { setMessage(e instanceof Error ? e.message : 'Xəta') }
    finally { setBusy('') }
  }

  async function scan() {
    setBusy('scan')
    try {
      const r=await fetch(API+'/api/scan',{method:'POST',headers:authHeaders()})
      const data=await r.json()
      if(!r.ok) throw new Error(data.error || 'Skan alınmadı')
      setLastScan(data.scannedAt)
      setMessage('Mənbələr yoxlanıldı. Yalnız təsdiqlənmiş bazarlar fürsət kimi göstərilir.')
      await load()
      const op=await fetch(API+'/api/opportunities')
      if(op.ok) setOpportunities((await op.json()).opportunities || [])
    } catch(e) { setMessage(e instanceof Error ? e.message : 'Skan xətası') }
    finally { setBusy('') }
  }

  const fmt=(value:string|null)=>value?new Date(value).toLocaleString('az-AZ'):'Hələ yoxdur'
  const title=(id:string)=>id==='sportmarket'?'SportMarket':'eTopaz'
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Crosshair size={25}/></div><div><b>ORHAN<span>SCAN</span></b><small>SMART ARBITRAGE</small></div></div>
      <div className="side-label">ƏSAS MENYU</div>
      <a className="nav active"><Activity size={18}/> Canlı monitorinq</a>
      <a className="nav"><CalendarDays size={18}/> Oyunlar və bazarlar</a>
      <a className="nav"><Bell size={18}/> Bildirişlər</a>
      <a className="nav"><LockKeyhole size={18}/> Mənbə bağlantıları</a>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span><b>Yalnız analiz</b><small>Avtomatik mərc yoxdur</small></span></div><small className="version">ORHANSCAN v0.2.0</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">OrhanScan <span>/</span> <b>Canlı monitorinq</b></div><div className="top-actions"><span className="live-dot"/><span className="muted">{message}</span></div></header>
      <div className="content">
        <div className="welcome"><div><div className="eyebrow"><Activity size={14}/> REAL MƏNBƏ MONİTORİNQİ</div><h1>Canlı <em>skaner</em></h1><p>İcazəli mənbələrdən əmsalları oxu, uyğun bazarları yoxla və arbitrajı hesabla.</p></div><button className="date-btn" onClick={scan} disabled={busy==='scan'}><RefreshCw size={16}/> {busy==='scan'?'Yoxlanılır':'İndi skan et'}</button></div>
        <div className="warning"><CircleAlert size={18}/><div><b>Doğrulama qaydası</b><span>Yalnız hadisə, seçim və hesablaşma qaydaları tam uyğunlaşdırılmış təzə əmsallar arbitraj hesabına daxil ediləcək. Xam səhifə məlumatı fürsət deyil.</span></div></div>
        <section className="token-panel"><div><b>Admin API token</b><small>Yalnız VPS-də yaratdığın tokeni daxil et. Brauzer sessiyasında saxlanılır.</small></div><input type="password" value={apiToken} placeholder="ADMIN_API_TOKEN" onChange={e=>{setApiToken(e.target.value);sessionStorage.setItem("orhanscan-token",e.target.value)}} autoComplete="off" /></section>
        <section className="stats">
          <div className="stat-card"><div className="stat-head">Təsdiqlənmiş fürsətlər</div><div className="stat-value">{opportunities.length}</div><div className="stat-foot">Yalnız yoxlanmış settlement state-lər</div></div>
          <div className="stat-card"><div className="stat-head">Mənbələr qoşulub</div><div className="stat-value">{sources.filter(s=>s.connected).length}/2</div><div className="stat-foot">SportMarket və eTopaz</div></div>
          <div className="stat-card"><div className="stat-head">Son skan</div><div className="stat-value small-value">{lastScan?fmt(lastScan):'Gözləyir'}</div><div className="stat-foot">Avtomatik yenilənmə: 10 saniyə status</div></div>
        </section>
        <section className="panel"><div className="panel-title"><div><div className="eyebrow">MƏNBƏLƏR</div><h2>Bookmaker bağlantıları</h2><p>Hər mənbənin öz brauzer sessiyası ayrıca saxlanılır.</p></div><button className="refresh" onClick={load}><RefreshCw size={15}/> Yenilə</button></div>
          <div className="source-grid">{['sportmarket','etopaz'].map(id=>{const s=sources.find(x=>x.source===title(id));return <div className="source-card" key={id}><div className="source-head"><div className={s?.connected?'source-logo connected':'source-logo'}>{id==='sportmarket'?'S':'e'}</div><div><b>{title(id)}</b><small>{s?.connected?'Brauzer sessiyası açıq':'Qoşulmayıb'}</small></div><span className={s?.connected?'status ok':'status'}>{s?.connected?'CONNECTED':'OFFLINE'}</span></div><div className="source-meta"><span>Oxunan əmsallar</span><b>{s?.rowCount ?? 0}</b></div><div className="source-meta"><span>Son məlumat</span><b>{fmt(s?.lastSnapshotAt ?? null)}</b></div>{(errors[id]||s?.lastError)&&<p className="error">{errors[id]||s?.lastError}</p>}<button className="connect-btn" onClick={()=>connect(id)} disabled={!!busy}>{busy===id?'Qoşulur...':s?.connected?'Sessiya yenidən qoş':'Brauzeri aç və qoş'} <ExternalLink size={14}/></button><small className="source-url">{s?.url || (id==='sportmarket'?'https://pro.sportmarket.com/':'https://etopaz.az/')}</small></div>})}</div>
        </section>
        <section className="panel"><div className="panel-title"><div><div className="eyebrow">XAM MƏLUMAT</div><h2>Oxunan əmsallar</h2><p>Bu sətirlər hələ avtomatik uyğunlaşdırılmayıb; ona görə qazanc fürsəti sayılmır.</p></div></div>
          {snapshots.length===0?<div className="empty"><WifiOff size={22}/> Hələ məlumat yoxdur. Əvvəl mənbəni qoş, sonra skan et.</div>:snapshots.map(s=><div className="snapshot" key={s.source}><div className="snapshot-head"><b>{s.source}</b><span>{s.rowCount} sətir · {fmt(s.observedAt)}</span><span className="unverified">UNVERIFIED</span></div>{s.rows.slice(0,12).map((r,i)=><div className="raw-row" key={i}><span>{r.eventText||'Hadisə adı müəyyən edilməyib'}</span><span>{r.marketText||'Bazar müəyyən edilməyib'}</span><b>{r.rawOdds}</b></div>)}{s.rowCount>12&&<small className="muted">və daha {s.rowCount-12} əmsal...</small>}</div>)}
        </section>
        <section className="panel"><div className="panel-title"><div><div className="eyebrow">NƏTİCƏLƏR</div><h2>Təsdiqlənmiş arbitrajlar</h2></div><span className="calc-badge">{opportunities.length} fürsət</span></div>
          {opportunities.length===0?<div className="empty"><Wifi size={22}/> Hələ təsdiqlənmiş fürsət yoxdur. Xam əmsallar avtomatik olaraq arbitraj kimi göstərilmir.</div>:opportunities.map((o,i)=><div className="opportunity" key={i}><b>ROI {o.opportunity.guaranteedRoiPercent.toFixed(2)}%</b><span>{o.opportunity.allocations.length} seçim · minimum payout hər nəticə üçün təmin edilir</span></div>)}
        </section>
        <footer>© 2026 ORHANSCAN <span>REAL SOURCE CONNECTORS</span><span>Avtomatik mərc yerləşdirilmir</span></footer>
      </div>
    </main>
  </div>
}
