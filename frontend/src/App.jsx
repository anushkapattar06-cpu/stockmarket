import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Bell, BriefcaseBusiness,
  Check, ChevronDown, CircleHelp, CloudUpload, Database, Download, FileSpreadsheet, FlaskConical,
  LayoutDashboard, LockKeyhole, LogOut, Menu, Settings, ShieldCheck, Sparkles, TrendingUp,
  UserRound, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  Bar, BarChart, Line, LineChart,
} from 'recharts'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'forecast', label: 'Forecast lab', icon: Sparkles },
  { id: 'datasets', label: 'Dataset studio', icon: Database },
  { id: 'evaluation', label: 'Model evaluation', icon: BarChart3 },
]

async function api(path, options = {}) {
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
  const token = localStorage.getItem('equityiq-token')
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`${API}${path}`, { ...options, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || `Request failed (${response.status})`)
  }
  return response.headers.get('content-type')?.includes('application/json') ? response.json() : response.blob()
}

const money = (value) => value == null ? '—' : `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

function AuthScreen({ mode, onMode, onSuccess }) {
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const register = mode === 'register'
  async function submit(event) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      const result = await api(`/auth/${register ? 'register' : 'login'}`, { method: 'POST', body: JSON.stringify(values) })
      localStorage.setItem('equityiq-token', result.access_token)
      localStorage.setItem('equityiq-user', JSON.stringify(result.user))
      onSuccess(result.user)
    } catch (reason) { setError(reason.message) } finally { setBusy(false) }
  }
  return <main className="auth-shell">
    <div className="auth-art"><div className="auth-brand"><span className="brand-mark"><Activity size={21} /></span> EquityIQ</div>
      <div className="auth-art-copy"><div className="eyebrow"><span className="live-dot" /> INTELLIGENCE FOR INVESTORS</div><h1>Clarity for your<br /><span>next move.</span></h1><p>Bring your own market data, evaluate proven models, and make better-informed decisions.</p>
        <div className="auth-mini-chart"><div className="mini-chart-head"><span>MODEL-DRIVEN INSIGHT</span><TrendingUp size={17} /></div><svg viewBox="0 0 430 105" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="authFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#65a4ff" stopOpacity=".38" /><stop offset="1" stopColor="#65a4ff" stopOpacity="0" /></linearGradient></defs><path d="M0 78 C28 75 38 51 68 59 S106 67 131 43 S171 61 199 48 S237 54 262 34 S302 48 323 29 S355 39 378 17 S405 29 430 6 V105 H0Z" fill="url(#authFill)"/><path d="M0 78 C28 75 38 51 68 59 S106 67 131 43 S171 61 199 48 S237 54 262 34 S302 48 323 29 S355 39 378 17 S405 29 430 6" fill="none" stroke="#80b6ff" strokeWidth="2.5" /></svg></div>
      </div><div className="auth-foot">Built for thoughtful, data-led investing <span>© 2025 EquityIQ</span></div>
    </div>
    <section className="auth-form-wrap"><div className="auth-form-card"><div className="mobile-brand"><span className="brand-mark"><Activity size={20} /></span> EquityIQ</div><div className="auth-kicker">YOUR MARKET, IN FOCUS</div><h2>{register ? 'Create your account' : 'Welcome back'}</h2><p className="muted">{register ? 'Start exploring your stock data with confidence.' : 'Sign in to continue to your investment workspace.'}</p>
      <form onSubmit={submit} className="auth-form">{register && <label>Full name<input autoComplete="name" required value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} placeholder="Alex Morgan" /></label>}<label>Email address<input type="email" autoComplete="email" required value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} placeholder="you@company.com" /></label><label>Password<input type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} required value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} placeholder="At least 8 characters" /></label>
        {error && <div className="inline-error">{error}</div>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button></form>
      <div className="auth-switch">{register ? 'Already have an account?' : 'New to EquityIQ?'} <button onClick={() => { setError(''); onMode(register ? 'login' : 'register') }}>{register ? 'Sign in' : 'Create an account'}</button></div><div className="auth-secure"><LockKeyhole size={14} /> Your data is encrypted and kept private.</div>
    </div><div className="auth-disclaimer">Forecasts are estimates based on uploaded historical data and are not financial advice.</div></section>
  </main>
}

function Sidebar({ active, onNavigate, user, onSignOut, mobileOpen, setMobileOpen }) {
  return <><div className={`sidebar-scrim ${mobileOpen ? 'visible' : ''}`} onClick={() => setMobileOpen(false)} /><aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
    <div className="sidebar-brand"><span className="brand-mark"><Activity size={20} /></span><span>Equity<span className="brand-light">IQ</span></span><button className="sidebar-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
    <div className="workspace-switch"><div className="workspace-icon">P</div><div><strong>Personal workspace</strong><small>Research plan</small></div><ChevronDown size={15} /></div>
    <div className="nav-caption">WORKSPACE</div><nav className="side-nav">{NAV.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => { onNavigate(id); setMobileOpen(false) }}><Icon size={18} /><span>{label}</span>{id === 'datasets' && <span className="nav-dot" />}</button>)}</nav>
    <div className="side-divider" /><div className="nav-caption">PREFERENCES</div><button className="nav-item" onClick={() => window.alert('Settings are managed through your workspace configuration.')}><Settings size={18} /><span>Settings</span></button><button className="nav-item" onClick={() => window.alert('Support: review the setup guide in README.md.')}><CircleHelp size={18} /><span>Help & support</span></button>
    <div className="sidebar-bottom"><div className="sidebar-upgrade"><div className="upgrade-icon"><Sparkles size={16} /></div><strong>Your analysis, your data</strong><p>Upload historical prices to unlock model-powered forecasts.</p><button onClick={() => { onNavigate('datasets'); setMobileOpen(false) }}>Add a dataset <ArrowRight size={14} /></button></div><div className="profile-row"><div className="avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'G'}</div><div className="profile-info"><strong>{user?.name || 'Guest analyst'}</strong><small>{user?.email || 'Demo workspace'}</small></div><button className="icon-button profile-logout" aria-label="Sign out" onClick={onSignOut}><LogOut size={17} /></button></div></div>
  </aside></>
}

function Topbar({ title, companies, selected, onSelect, onOpenMenu, user }) {
  return <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open menu"><Menu size={21} /></button><div><div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div><div className="topbar-title">{title}</div></div></div><div className="topbar-actions"><label className="company-select-wrap"><BriefcaseBusiness size={15} /><select aria-label="Select company" value={selected} onChange={(e) => onSelect(e.target.value)}>{companies.map((company) => <option key={company.symbol} value={company.symbol}>{company.name}</option>)}</select><ChevronDown size={14} /></label><button className="icon-button notification-button" aria-label="Notifications" onClick={() => window.alert('You are all caught up.')}><Bell size={18} /><i /></button><div className="top-avatar" title={user?.name || 'Guest analyst'}>{user?.name?.slice(0, 1)?.toUpperCase() || 'G'}</div></div></header>
}

function SampleNotice() { return <div className="sample-notice"><span className="sample-pill">SAMPLE DATA</span><span>Illustrative dashboard values only — not live prices or actual model predictions.</span><ShieldCheck size={15} /></div> }

function Overview({ market, marketError, companies, selected, onNavigate }) {
  const [range, setRange] = useState('1Y')
  const chartData = useMemo(() => {
    if (!market?.series) return []
    const divisor = range === '1M' ? 6 : range === '3M' ? 2 : range === '6M' ? 1.4 : 1
    return market.series.filter((_, index) => index % Math.ceil(divisor) === 0).map((point, index) => ({ ...point, date: `D${index + 1}` }))
  }, [market, range])
  const company = companies.find((item) => item.symbol === selected)
  return <div className="page-content"><div className="welcome-row"><div><div className="eyebrow">MONDAY, MARKET OVERVIEW</div><h1>Good morning{company ? `, ${company.name.split(' ')[0]}` : ''} <span className="wave">✦</span></h1><p className="muted">Here’s your portfolio intelligence at a glance.</p></div><button className="button button-primary" onClick={() => onNavigate('forecast')}><Sparkles size={16} /> Open forecast lab</button></div>
    <SampleNotice />{marketError && <div className="inline-error api-error">{marketError} — Start the Flask API to load dashboard data.</div>}
    <section className="metric-grid"><article className="metric-card"><div className="metric-top"><span>REFERENCE PRICE</span><span className="metric-icon blue"><TrendingUp size={17} /></span></div><div className="metric-value">{money(market?.company?.price)}</div><div className={`metric-foot ${market?.company?.change < 0 ? 'negative' : 'positive'}`}>{market?.company?.change == null ? '—' : `${market.company.change > 0 ? '+' : ''}${market.company.change}%`} <span>sample change</span></div></article>
      <article className="metric-card"><div className="metric-top"><span>MARKET CAPITALIZATION</span><span className="metric-icon violet"><BriefcaseBusiness size={17} /></span></div><div className="metric-value">{market?.market_cap || '—'}</div><div className="metric-foot neutral">Company snapshot <span>sample</span></div></article><article className="metric-card"><div className="metric-top"><span>TRADING VOLUME</span><span className="metric-icon green"><Activity size={17} /></span></div><div className="metric-value">{market?.volume || '—'}</div><div className="metric-foot neutral">Illustrative activity <span>sample</span></div></article><article className="metric-card"><div className="metric-top"><span>MODEL STATUS</span><span className="metric-icon amber"><FlaskConical size={17} /></span></div><div className="metric-value status-value">Awaiting data</div><div className="metric-foot neutral">Upload historical prices <span>to begin</span></div></article></section>
    <div className="content-grid"><section className="panel chart-panel"><div className="panel-heading"><div><div className="panel-title">Price history</div><div className="panel-subtitle">{company?.name || 'Selected company'} · illustrative sample series</div></div><div className="range-switch">{['1M', '3M', '6M', '1Y'].map((item) => <button className={range === item ? 'selected' : ''} key={item} onClick={() => setRange(item)}>{item}</button>)}</div></div>
        <div className="chart-legend"><span><i className="legend-dot blue-dot" /> Sample closing price</span><span className="chart-source">Sample fixture · not exchange data</span></div><div className="main-chart">{chartData.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}><defs><linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3979f6" stopOpacity={0.19} /><stop offset="95%" stopColor="#3979f6" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#94a0b4', fontSize: 11 }} interval={Math.max(0, Math.floor(chartData.length / 6) - 1)} /><YAxis orientation="right" tickLine={false} axisLine={false} tick={{ fill: '#94a0b4', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(value)}`} domain={['auto', 'auto']} /><Tooltip formatter={(value) => [money(value), 'Sample close']} contentStyle={{ border: '1px solid #e8edf5', borderRadius: 10, boxShadow: '0 8px 24px #172b4d12' }} /><Area type="monotone" dataKey="close" stroke="#3979f6" strokeWidth={2.5} fill="url(#priceFill)" activeDot={{ r: 4, strokeWidth: 0 }} /></AreaChart></ResponsiveContainer> : <div className="empty-chart">Connect to the API to load the sample chart.</div>}</div>
      </section><section className="panel watchlist-panel"><div className="panel-heading"><div><div className="panel-title">Watchlist</div><div className="panel-subtitle">Company reference list</div></div><button className="text-button" onClick={() => onNavigate('datasets')}>Analyze data <ArrowRight size={14} /></button></div><div className="watchlist">{companies.map((item) => <div className={`watch-row ${item.symbol === selected ? 'current' : ''}`} key={item.symbol}><span className="company-symbol" style={{ '--company-color': item.color }}>{item.symbol.slice(0, 2)}</span><div className="watch-company"><strong>{item.name}</strong><small>{item.symbol}</small></div><div className="watch-change"><strong>{money(item.price)}</strong><small className={item.change >= 0 ? 'positive' : 'negative'}>{item.change > 0 ? '+' : ''}{item.change}% <span className="sample-tiny">sample</span></small></div></div>)}</div><div className="watchlist-foot"><span className="live-dot gray-dot" /> Reference values are fixtures, not real-time quotes.</div></section></div>
    <div className="bottom-grid"><section className="panel insight-panel"><div className="insight-icon"><Sparkles size={18} /></div><div><div className="panel-title">Your next step</div><p>Upload a historical price file to train a model and generate a forecast grounded in your data.</p><button className="text-button" onClick={() => onNavigate('datasets')}>Go to dataset studio <ArrowRight size={14} /></button></div></section><section className="panel integrity-panel"><div className="integrity-icon"><ShieldCheck size={19} /></div><div><strong>Transparent by design</strong><p>Demo figures are labeled. Forecasts stay locked until a model is trained on your own dataset.</p></div><Check size={17} className="check-icon" /></section></div>
  </div>
}

function DatasetStudio({ dataset, setDataset, setToast }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function upload(file) {
    if (!file) return
    setBusy(true); setError('')
    const form = new FormData(); form.append('file', file)
    try { const result = await api('/datasets/upload', { method: 'POST', body: form }); setDataset(result); setToast('Dataset uploaded and inspected.') }
    catch (reason) { setError(reason.message) } finally { setBusy(false) }
  }
  async function clean() {
    setBusy(true); setError('')
    try { const result = await api(`/datasets/${dataset.dataset_id}/clean`, { method: 'POST' }); const refreshed = await api(`/datasets/${dataset.dataset_id}`); setDataset(refreshed); setToast(`Cleaned ${result.removed_duplicates} duplicate rows.`) }
    catch (reason) { setError(reason.message) } finally { setBusy(false) }
  }
  async function download() {
    try { const blob = await api(`/datasets/${dataset.dataset_id}/download`); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'cleaned-stock-dataset.csv'; anchor.click(); URL.revokeObjectURL(url) }
    catch (reason) { setError(reason.message) }
  }
  return <div className="page-content"><div className="welcome-row"><div><div className="eyebrow">DATA MANAGEMENT</div><h1>Dataset studio</h1><p className="muted">Import, inspect, clean, and prepare your historical price data.</p></div><div className="secure-chip"><LockKeyhole size={14} /> Processed in this session</div></div>
    <div className="dataset-layout"><section className="panel upload-panel"><div className="section-heading"><div className="section-icon"><CloudUpload size={19} /></div><div><h2>Upload historical data</h2><p>Bring a CSV or Excel file with dated price observations.</p></div></div><label className="dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); upload(event.dataTransfer.files?.[0]) }}><input type="file" accept=".csv,.xlsx,.xls" onChange={(event) => upload(event.target.files?.[0])} disabled={busy} /><span className="upload-symbol"><CloudUpload size={22} /></span><strong>{busy ? 'Processing file…' : 'Drop your file here or browse'}</strong><span>CSV, XLSX, or XLS · max 12 MB</span><span className="button button-secondary browse-button">Choose file <ArrowRight size={14} /></span></label>{error && <div className="inline-error">{error}</div>}<div className="upload-notes"><span><Check size={14} /> Missing value detection</span><span><Check size={14} /> Duplicate row checks</span><span><Check size={14} /> Download cleaned CSV</span></div></section>
      <section className="panel requirements-panel"><div className="panel-title">Recommended columns</div><p className="muted">A time series should include a numeric close price and, ideally, a date column.</p><div className="column-example"><span>DATE</span><span>OPEN</span><span>HIGH</span><span>LOW</span><span className="highlight-column">CLOSE</span></div><div className="requirements-tip"><FileSpreadsheet size={16} /><span>At least 24 valid price observations are needed for model training.</span></div></section></div>
    {dataset && <section className="panel dataset-preview"><div className="panel-heading"><div><div className="panel-title"><FileSpreadsheet size={17} /> {dataset.filename}</div><div className="panel-subtitle">{dataset.row_count} rows · {dataset.column_count} columns {dataset.is_cleaned && <span className="clean-badge"><Check size={12} /> Cleaned</span>}</div></div><div className="dataset-actions"><button className="button button-secondary" onClick={clean} disabled={busy}><Sparkles size={15} /> Clean dataset</button><button className="button button-secondary" onClick={download}><Download size={15} /> Download CSV</button></div></div>
        <div className="quality-grid"><div><span>MISSING CELLS</span><strong className={dataset.missing_cells ? 'warn-number' : ''}>{dataset.missing_cells}</strong></div><div><span>DUPLICATE ROWS</span><strong className={dataset.duplicate_rows ? 'warn-number' : ''}>{dataset.duplicate_rows}</strong></div><div><span>ROWS READY</span><strong>{dataset.row_count}</strong></div></div><div className="table-scroll"><table><thead><tr>{dataset.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{dataset.preview.map((row, index) => <tr key={index}>{dataset.columns.map((column) => <td key={column}>{row[column] == null ? <span className="missing-cell">Missing</span> : String(row[column])}</td>)}</tr>)}</tbody></table></div><div className="dataset-footnote">Preview shows up to 8 rows. Uploaded datasets are held in API memory for this session; export a copy if you need persistence.</div></section>}
  </div>
}

function ForecastLab({ dataset, onNavigate, setToast }) {
  const [algorithm, setAlgorithm] = useState('random_forest')
  const [target, setTarget] = useState('')
  const [horizon, setHorizon] = useState(5)
  const [training, setTraining] = useState(false)
  const [predicting, setPredicting] = useState(false)
  const [trained, setTrained] = useState(null)
  const [prediction, setPrediction] = useState(null)
    const holdoutData = useMemo(() => trained?.evaluation?.actual?.map((actual, index) => ({ period: index + 1, actual, predicted: trained.evaluation.predicted[index] })) || [], [trained])
    {trained && <><div className="training-result"><div><span className="result-check"><Check size={15} /></span><div><strong>Model trained successfully</strong><small>{trained.observations} observations · target: {trained.target_column}</small></div></div><div className="training-metrics"><span>MAE <strong>{trained.metrics.mae.toFixed(3)}</strong></span><span>RMSE <strong>{trained.metrics.rmse.toFixed(3)}</strong></span><span>R² <strong>{trained.metrics.r2 == null ? 'N/A' : trained.metrics.r2.toFixed(3)}</strong></span></div><button className="button button-primary" onClick={predict} disabled={predicting}>{predicting ? 'Generating…' : 'Generate forecast'} <Sparkles size={15} /></button></div><div className="actual-predicted-panel"><div><strong>Actual vs predicted · holdout</strong><span>Chronological evaluation points from your uploaded dataset</span></div><div className="holdout-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={holdoutData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey="period" tickLine={false} axisLine={false} tick={{ fill: '#94a0b4', fontSize: 10 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#94a0b4', fontSize: 10 }} domain={['auto', 'auto']} /><Tooltip contentStyle={{ border: '1px solid #e8edf5', borderRadius: 9, fontSize: 10 }} /><Line type="monotone" dataKey="actual" name="Actual" stroke="#253957" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="predicted" name="Predicted" stroke="#3979f6" strokeWidth={2} strokeDasharray="5 4" dot={false} /></LineChart></ResponsiveContainer></div><div className="holdout-legend"><span><i className="actual-legend" /> Actual holdout price</span><span><i className="predicted-legend" /> Model prediction</span></div></div></>}
  const [error, setError] = useState('')
  async function trainModel() {
    if (!dataset?.dataset_id) { setError('Upload a dataset first in Dataset studio.'); return }
    setTraining(true); setError(''); setPrediction(null)
    try { const result = await api('/models/train', { method: 'POST', body: JSON.stringify({ dataset_id: dataset.dataset_id, company: 'Uploaded dataset', algorithm, target_column: target || undefined }) }); setTrained(result); setToast(`${algorithm === 'lstm' ? 'LSTM' : 'Random Forest'} trained on uploaded data.`) }
    catch (reason) { setError(reason.message) } finally { setTraining(false) }
  }
  async function predict() {
    setPredicting(true); setError('')
    try { setPrediction(await api('/models/predict', { method: 'POST', body: JSON.stringify({ dataset_id: dataset.dataset_id, horizon: Number(horizon) }) })) }
    catch (reason) { setError(reason.message) } finally { setPredicting(false) }
  }
  return <div className="page-content"><div className="welcome-row"><div><div className="eyebrow">PREDICTIVE ANALYTICS</div><h1>Forecast lab</h1><p className="muted">Train a model on your historical prices and inspect its forecast.</p></div><div className="model-chip"><span className="live-dot" /> Forecasts require trained data</div></div>
    {!dataset && <div className="empty-state panel"><div className="empty-state-icon"><Database size={22} /></div><h2>No dataset connected</h2><p>Predictions are disabled until you upload historical price data. No fabricated forecast values are shown.</p><button className="button button-primary" onClick={() => onNavigate('datasets')}>Upload a dataset <ArrowRight size={15} /></button></div>}
    <section className="panel model-setup"><div className="section-heading"><div className="section-icon purple"><FlaskConical size={19} /></div><div><h2>Configure your model</h2><p>Training and evaluation use chronological holdout data from your upload.</p></div></div><div className="form-grid"><label>Algorithm<select value={algorithm} onChange={(e) => { setAlgorithm(e.target.value); setTrained(null); setPrediction(null) }}><option value="random_forest">Random Forest</option><option value="lstm">LSTM neural network</option></select></label><label>Price column <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Auto-detect (e.g. Close)" /></label><label>Forecast horizon<select value={horizon} onChange={(e) => setHorizon(e.target.value)}>{[1, 3, 5, 7, 10, 14, 30].map((days) => <option key={days} value={days}>{days} observations</option>)}</select></label><div className="form-action"><button className="button button-primary" onClick={trainModel} disabled={training || !dataset}>{training ? 'Training model…' : 'Train model'} <ArrowRight size={15} /></button></div></div>{dataset && <div className="connected-dataset"><Database size={14} /> Dataset connected: <strong>{dataset.filename}</strong> · {dataset.row_count} rows</div>}{error && <div className="inline-error">{error}</div>}
      {trained && <div className="training-result"><div><span className="result-check"><Check size={15} /></span><div><strong>Model trained successfully</strong><small>{trained.observations} observations · target: {trained.target_column}</small></div></div><div className="training-metrics"><span>MAE <strong>{trained.metrics.mae.toFixed(3)}</strong></span><span>RMSE <strong>{trained.metrics.rmse.toFixed(3)}</strong></span><span>R² <strong>{trained.metrics.r2 == null ? 'N/A' : trained.metrics.r2.toFixed(3)}</strong></span></div><button className="button button-primary" onClick={predict} disabled={predicting}>{predicting ? 'Generating…' : 'Generate forecast'} <Sparkles size={15} /></button></div>}</section>
    {prediction && <><SampleNoticeActual /><section className="panel prediction-panel"><div className="panel-heading"><div><div className="panel-title">Model forecast</div><div className="panel-subtitle">{prediction.algorithm === 'lstm' ? 'LSTM' : 'Random Forest'} · based on your uploaded dataset</div></div><div className={`signal-badge ${prediction.signal.toLowerCase()}`}>{prediction.signal === 'BUY' ? <ArrowUpRight size={15} /> : prediction.signal === 'SELL' ? <ArrowDownRight size={15} /> : <Activity size={14} />}{prediction.signal} signal</div></div><div className="forecast-summary"><div><span>LAST UPLOADED VALUE</span><strong>{money(prediction.current_price)}</strong></div><div><span>LAST FORECAST VALUE</span><strong>{money(prediction.forecast.at(-1)?.price)}</strong></div><div><span>HORIZON</span><strong>{prediction.forecast.length} periods</strong></div></div><div className="table-scroll"><table><thead><tr><th>Period</th><th>Forecast</th><th>Lower estimate</th><th>Upper estimate</th></tr></thead><tbody>{prediction.forecast.map((row) => <tr key={row.step}><td>+{row.step}</td><td><strong>{money(row.price)}</strong></td><td>{money(row.lower)}</td><td>{money(row.upper)}</td></tr>)}</tbody></table></div><div className="forecast-disclaimer"><ShieldCheck size={15} /><span>{prediction.uncertainty_method} Signal rules: BUY above +2.5%, SELL below −2.5%, otherwise HOLD. {prediction.disclaimer}</span></div></section></>}
  </div>
}

function SampleNoticeActual() { return <div className="actual-notice"><span className="actual-pill">MODEL OUTPUT</span><span>Forecast generated from the uploaded dataset. This is an estimate, not financial advice.</span></div> }

function Evaluation({ dataset, onNavigate }) {
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function compare() {
    if (!dataset) { setError('Upload a dataset first in Dataset studio.'); return }
    setBusy(true); setError(''); setResults([])
    const collected = []
    for (const algorithm of ['random_forest', 'lstm']) {
      try { collected.push(await api('/models/train', { method: 'POST', body: JSON.stringify({ dataset_id: dataset.dataset_id, algorithm, company: 'Uploaded dataset' }) })) }
      catch (reason) { collected.push({ algorithm, error: reason.message }) }
      setResults([...collected])
    }
    setBusy(false)
  }
  const usable = results.filter((item) => item.metrics)
  return <div className="page-content"><div className="welcome-row"><div><div className="eyebrow">MODEL QUALITY</div><h1>Model evaluation</h1><p className="muted">Compare error metrics computed on a time-ordered holdout split.</p></div><button className="button button-primary" onClick={compare} disabled={busy || !dataset}>{busy ? 'Evaluating…' : 'Compare models'} <BarChart3 size={16} /></button></div>
    {!dataset && <div className="empty-state panel compact-empty"><div className="empty-state-icon"><Database size={22} /></div><h2>Dataset needed for evaluation</h2><p>Metrics are calculated from uploaded observations; no sample evaluation scores are displayed.</p><button className="button button-primary" onClick={() => onNavigate('datasets')}>Open dataset studio <ArrowRight size={15} /></button></div>}
    <div className="evaluation-layout"><section className="panel evaluation-panel"><div className="panel-heading"><div><div className="panel-title">Performance metrics</div><div className="panel-subtitle">Lower MAE / RMSE is better · higher R² is better</div></div>{dataset && <span className="dataset-tag"><Database size={13} /> {dataset.filename}</span>}</div>{error && <div className="inline-error">{error}</div>}{results.length === 0 ? <div className="evaluation-empty"><div className="metric-bars"><span /><span /><span /><span /><span /></div><strong>Run a comparison to see results</strong><span>Models are evaluated only on data you provide.</span></div> : <div className="comparison-list">{results.map((item) => item.metrics ? <div className="comparison-row" key={item.algorithm}><div className="model-name"><span className={`model-avatar ${item.algorithm}`}>{item.algorithm === 'lstm' ? 'L' : 'RF'}</span><div><strong>{item.algorithm === 'lstm' ? 'LSTM' : 'Random Forest'}</strong><small>{item.observations} observations</small></div></div><div className="compare-metric"><small>MAE</small><strong>{item.metrics.mae.toFixed(4)}</strong></div><div className="compare-metric"><small>RMSE</small><strong>{item.metrics.rmse.toFixed(4)}</strong></div><div className="compare-metric"><small>R² SCORE</small><strong>{item.metrics.r2 == null ? 'N/A' : item.metrics.r2.toFixed(4)}</strong></div></div> : <div className="model-error-row" key={item.algorithm}><span>{item.algorithm === 'lstm' ? 'LSTM' : 'Random Forest'}</span><small>{item.error}</small></div>)}</div>}</section>
      <section className="panel metrics-guide"><div className="panel-title">How to read the metrics</div><div className="guide-item"><span className="guide-mark">01</span><div><strong>MAE</strong><p>Average absolute difference between predicted and observed prices, in your target column’s units.</p></div></div><div className="guide-item"><span className="guide-mark">02</span><div><strong>RMSE</strong><p>Like MAE, but puts more weight on larger prediction errors.</p></div></div><div className="guide-item"><span className="guide-mark">03</span><div><strong>R² score</strong><p>Variance explained on the holdout. Negative values can occur when the model performs poorly.</p></div></div><div className="guide-caveat"><ShieldCheck size={16} /> Historical fit does not guarantee future performance.</div></section></div>
    {usable.length > 0 && <section className="panel metric-chart-panel"><div className="panel-heading"><div><div className="panel-title">Error profile</div><div className="panel-subtitle">Relative metric values from this evaluation</div></div></div><div className="eval-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={usable.map((item) => ({ model: item.algorithm === 'lstm' ? 'LSTM' : 'Random Forest', MAE: item.metrics.mae, RMSE: item.metrics.rmse }))} barGap={9}><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey="model" tickLine={false} axisLine={false} tick={{ fill: '#748198', fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#94a0b4', fontSize: 11 }} /><Tooltip /><Bar dataKey="MAE" fill="#3979f6" radius={[5, 5, 0, 0]} /><Bar dataKey="RMSE" fill="#9c8cf8" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></section>}
  </div>
}

export default function App() {
  const [page, setPage] = useState('overview')
  const [authMode, setAuthMode] = useState('')
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('equityiq-user') || 'null') } catch { return null } })
  const [companies, setCompanies] = useState([])
  const [selected, setSelected] = useState('RELIANCE')
  const [market, setMarket] = useState(null)
  const [marketError, setMarketError] = useState('')
  const [dataset, setDataset] = useState(null)
  const [toast, setToast] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const pageTitle = NAV.find((item) => item.id === page)?.label || 'Overview'
  const loadMarket = useCallback(async () => {
    try { const [companyResult, overviewResult] = await Promise.all([api('/market/companies'), api(`/market/overview?symbol=${selected}`)]); setCompanies(companyResult.companies); setMarket(overviewResult); setMarketError('') }
    catch (error) { setMarketError(error.message); setMarket(null) }
  }, [selected])
  useEffect(() => { loadMarket() }, [loadMarket])
  useEffect(() => { if (!toast) return; const timeout = setTimeout(() => setToast(''), 3500); return () => clearTimeout(timeout) }, [toast])
  function signOut() { localStorage.removeItem('equityiq-token'); localStorage.removeItem('equityiq-user'); setUser(null); setAuthMode('login') }
  if (authMode) return <AuthScreen mode={authMode} onMode={setAuthMode} onSuccess={(nextUser) => { setUser(nextUser); setAuthMode('') }} />
  return <div className="app-shell"><Sidebar active={page} onNavigate={setPage} user={user} onSignOut={signOut} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
    <main className="main-area"><Topbar title={pageTitle} companies={companies} selected={selected} onSelect={setSelected} onOpenMenu={() => setMobileOpen(true)} user={user} />
      {page === 'overview' && <Overview market={market} marketError={marketError} companies={companies} selected={selected} onNavigate={setPage} />}
      {page === 'datasets' && <DatasetStudio dataset={dataset} setDataset={setDataset} setToast={setToast} />}
      {page === 'forecast' && <ForecastLab dataset={dataset} onNavigate={setPage} setToast={setToast} />}
      {page === 'evaluation' && <Evaluation dataset={dataset} onNavigate={setPage} />}
      <footer className="app-footer"><span>EquityIQ <b>·</b> Investment decision support</span><span>Forecasts are estimates, not financial advice.</span><button onClick={() => setAuthMode(user ? 'login' : 'login')}>{user ? 'Switch account' : 'Sign in'} <UserRound size={13} /></button></footer>
    </main>{toast && <div className="toast"><span><Check size={16} /></span>{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button></div>}
  </div>
}
