import { useMemo, useState } from 'react'
import { Activity, ArrowDownUp, Bell, CalendarDays, CheckCircle2, ChevronDown, CircleHelp, Clock3, Crosshair, Filter, LockKeyhole, Menu, RefreshCw, Search, ShieldCheck, Sparkles, TrendingUp, Wallet } from 'lucide-react'

type Outcome = '1' | 'X' | '2'
type Book = 'SportMarket' | 'eTopaz'
type Price = { id: string; book: Book; outcome: Outcome; odds: string }
const initial: Price[] = [
  { id: 'a', book: 'SportMarket', outcome: '1', odds: '2.18' },
  { id: 'b', book: 'SportMarket', outcome: 'X', odds: '3.40' },
  { id: 'c', book: 'SportMarket', outcome: '2', odds: '3.55' },
  { id: 'd', book: 'eTopaz', outcome: '1', odds: '2.12' },
  { id: 'e', book: 'eTopaz', outcome: 'X', odds: '3.65' },
  { id: 'f', book: 'eTopaz', outcome: '2', odds: '3.70' },
]
const outcomes: Outcome[] = ['1', 'X', '2']

function App() {
  const [prices, setPrices] = useState(initial)
  const [stake, setStake] = useState('100')
  const [filter, setFilter] = useState('all')
  const [notice, setNotice] = useState('Nümunə əmsallar — canlı məlumat deyil')
  const [menu, setMenu] = useState(false)

  const best = useMemo(() => outcomes.map(outcome => {
    const candidates = prices.filter(p => p.outcome === outcome && Number(p.odds) > 1 && Number.isFinite(Number(p.odds)))
    return candidates.sort((a, b) => Number(b.odds) - Number(a.odds))[0]
  }), [prices])

  const calculation = useMemo(() => {
    const valid = best.every(Boolean)
    const inverseSum = valid ? best.reduce((sum, p) => sum + 1 / Number(p!.odds), 0) : Infinity
    const total = Math.max(0, Number(stake) || 0)
    const arb = valid && inverseSum > 0 && inverseSum < 1
    const stakes = valid ? best.map(p => total * (1 / Number(p!.odds)) / inverseSum) : []
    const payouts = valid ? best.map((p, i) => stakes[i] * Number(p!.odds)) : []
    const minPayout = payouts.length ? Math.min(...payouts) : 0
    const profit = minPayout - total
    return { valid, inverseSum, arb, stakes, minPayout, profit, roi: total > 0 ? profit / total * 100 : 0 }
  }, [best, stake])

  function updatePrice(id: string, odds: string) {
    setPrices(current => current.map(p => p.id === id ? { ...p, odds } : p))
    setNotice('Əmsallar əl ilə dəyişdirilib · yoxlanılmayıb')
  }

  const filtered = prices.filter(p => filter === 'all' || p.book === filter)
  const money = (n: number) => n.toFixed(2) + ' ₼'

  return <div className="shell">
    <aside className={menu ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark"><Crosshair size={25}/></div><div><b>ORHAN<span>SCAN</span></b><small>SMART ARBITRAGE</small></div></div>
      <div className="side-label">ƏSAS MENYU</div>
      <a className="nav active"><Activity size={18}/> İcmal</a>
      <a className="nav"><Search size={18}/> Fürsət axtarışı</a>
      <a className="nav"><CalendarDays size={18}/> Oyun cədvəli</a>
      <a className="nav"><Wallet size={18}/> Mərc kalkulyatoru</a>
      <div className="side-label second">TƏNZİMLƏMƏLƏR</div>
      <a className="nav"><Bell size={18}/> Bildirişlər</a>
      <a className="nav"><LockKeyhole size={18}/> Hesab bağlantıları</a>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span><b>Təhlükəsiz rejim</b><small>Yalnız analiz · mərc etmir</small></span></div><small className="version">ORHANSCAN v0.1.0</small></div>
    </aside>

    <main className="main">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMenu(!menu)}><Menu/></button><div className="crumb">İcmal <span>/</span> <b>Arbitraj skaneri</b></div><div className="top-actions"><span className="live-dot"/> <span className="muted">Sistem hazırdır</span><button className="icon-btn"><Bell size={18}/></button><div className="avatar">OS</div></div></header>
      <div className="content">
        <div className="welcome"><div><div className="eyebrow"><Sparkles size={14}/> AĞILLI ƏMSAL ANALİZİ</div><h1>Arbitraj <em>İcmalı</em></h1><p>İki bukmeker arasında əmsalları müqayisə et və mümkün fərqləri tap.</p></div><button className="date-btn"><CalendarDays size={16}/> Bu gün <ChevronDown size={15}/></button></div>

        <div className="warning"><div className="warning-icon"><CircleHelp size={17}/></div><div><b>Demo rejim</b><span>{notice}. Real fürsət kimi qəbul etmə. Canlı skan hələ qoşulmayıb.</span></div><span className="demo-tag">DEMO</span></div>

        <section className="stats">
          <div className="stat-card"><div className="stat-head">Aktiv fürsətlər <span className="stat-icon"><Crosshair size={17}/></span></div><div className="stat-value">—</div><div className="stat-foot">Canlı mənbə qoşulmayıb</div></div>
          <div className="stat-card"><div className="stat-head">Ən yüksək ROI <span className="stat-icon gold"><TrendingUp size={17}/></span></div><div className="stat-value">—</div><div className="stat-foot">Təsdiqlənmiş məlumat yoxdur</div></div>
          <div className="stat-card"><div className="stat-head">Son yoxlama <span className="stat-icon"><Clock3 size={17}/></span></div><div className="stat-value small-value">Gözləyir</div><div className="stat-foot">Avtomatik skan aktiv deyil</div></div>
        </section>

        <section className="panel">
          <div className="panel-title"><div><div className="eyebrow">MANUAL TEST ZONASI</div><h2>Əmsal müqayisəsi <span className="pill">1X2</span></h2><p>Əmsalları daxil et — kalkulyator bütün 3 nəticəni yoxlasın.</p></div><button className="refresh" onClick={() => {setPrices(initial);setNotice('Demo əmsallar bərpa edildi')}}><RefreshCw size={15}/> Sıfırla</button></div>
          <div className="book-tabs"><button className={filter==='all'?'selected':''} onClick={()=>setFilter('all')}>Hamısı</button><button className={filter==='SportMarket'?'selected':''} onClick={()=>setFilter('SportMarket')}>SportMarket</button><button className={filter==='eTopaz'?'selected':''} onClick={()=>setFilter('eTopaz')}>eTopaz</button><span className="market-label"><Filter size={14}/> Futbol · 1X2</span></div>
          <div className="odds-grid"><div className="grid-head"><span>Bukmeker</span><span>1 · Ev sahibi</span><span>X · Heç-heçə</span><span>2 · Qonaq</span></div>
            {(['SportMarket','eTopaz'] as Book[]).filter(book=>filter==='all'||filter===book).map(book=><div className="book-row" key={book}><div className="book-name"><span className={book==='SportMarket'?'book-logo sm':'book-logo et'}>{book==='SportMarket'?'S':'e'}</span><b>{book}</b></div>{outcomes.map(outcome=>{const p=prices.find(x=>x.book===book&&x.outcome===outcome)!;return <label className="odd-input" key={p.id}><input value={p.odds} inputMode="decimal" onChange={e=>updatePrice(p.id,e.target.value)} aria-label={book+' '+outcome}/></label>})}</div>)}
          </div>
          <div className="panel-note"><span className="muted-dot"/> Qiymətlər nümunədir. Real bukmeker əmsalları ilə əlaqə yoxdur.</div>
        </section>

        <section className="results">
          <div className="panel result-panel"><div className="panel-title compact"><div><div className="eyebrow">HESABLAMA MƏRKƏZİ</div><h2>Arbitraj yoxlaması</h2></div><span className="calc-badge">1X2 · 3 nəticə</span></div>
            <div className="stake-control"><label>Ümumi məbləğ</label><div className="stake-input"><input value={stake} inputMode="decimal" onChange={e=>setStake(e.target.value)}/><span>AZN</span></div></div>
            <div className="outcome-list">{best.map((p,i)=><div className="outcome" key={outcomes[i]}><div className="outcome-left"><span className="outcome-code">{outcomes[i]}</span><span><b>{outcomes[i]==='1'?'Ev sahibi':outcomes[i]==='X'?'Heç-heçə':'Qonaq'}</b><small>{p ? p.book : 'Əmsal yoxdur'}</small></span></div><div className="outcome-right"><b>{p ? Number(p.odds).toFixed(2) : '—'}</b><small>{calculation.stakes[i] ? 'Mərc: '+money(calculation.stakes[i]) : '—'}</small></div></div>)}</div>
            <div className="calc-total"><span>Minimum mümkün ödəniş</span><b>{calculation.valid ? money(calculation.minPayout) : '—'}</b></div>
            <div className="calc-total"><span>Minimum xalis nəticə</span><b className={calculation.arb?'positive':'negative'}>{calculation.valid ? (calculation.profit>=0?'+':'')+money(calculation.profit) : '—'}</b></div>
            <div className="roi-row"><span>Hesablanmış ROI</span><strong className={calculation.arb?'positive':'negative'}>{calculation.valid ? calculation.roi.toFixed(2)+'%' : '—'}</strong></div>
            <div className={calculation.arb?'verdict good':'verdict neutral'}>{calculation.arb?<><CheckCircle2 size={18}/><span><b>Riyazi arbitraj namizədi</b><small>Yalnız daxil edilmiş demo əmsallara əsaslanır.</small></span></>:<><CircleHelp size={18}/><span><b>Arbitraj aşkarlanmadı</b><small>Bu əmsallarla bütün nəticələrdə müsbət gəlir yoxdur.</small></span></>}</div>
          </div>
          <div className="panel how-panel"><div className="eyebrow">VACİB QEYD</div><h2>Riyazi fürsət ≠ zəmanətli qazanc</h2><p>Hesablamanın düzgün olması üçün eyni oyun, eyni bazar və eyni hesablaşma qaydaları uyğun gəlməlidir.</p><ul><li>Əmsallar dəyişə və ya dayandırıla bilər.</li><li>Mərc limitləri və yuvarlaqlaşdırma nəticəni dəyişə bilər.</li><li>Hər iki mərc qəbul edilməyənədək qazanc zəmanətli deyil.</li><li>Push, void və əlavə vaxt qaydaları ayrıca yoxlanmalıdır.</li></ul><div className="disclaimer"><ShieldCheck size={17}/> Tətbiq avtomatik mərc yerləşdirmir.</div></div>
        </section>
        <footer>© 2026 ORHANSCAN <span>SMART ARBITRAGE SCANNER</span><span>Analiz üçündür · Risk mövcuddur</span></footer>
      </div>
    </main>
  </div>
}

export default App