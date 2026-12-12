import { useEffect, useState } from 'react'
import Plot from './components/Plot'
import { Atom, Activity, FlaskConical, Gauge, Waves, Cpu, BookOpen, ShieldCheck, Microscope } from 'lucide-react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

function downloadText(filename:string, text:string, type='text/plain'){
  const blob=new Blob([text],{type})
  const url=URL.createObjectURL(blob)
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.download=filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

function downloadCsv(filename:string, header:string[], rows:(string|number)[][]){
  const escape=(value:string|number)=>`"${String(value).replaceAll('"','""')}"`
  downloadText(filename,[header.map(escape).join(','),...rows.map(row=>row.map(escape).join(','))].join('\n'),'text/csv;charset=utf-8')
}

const modules = [
  ['Overview', Atom], ['CF Model Validation', Microscope],
  ['Corbino Thermal Transport', Activity], ['Experimental Data Analysis', FlaskConical],
  ['Quantum Hall Effect', Gauge], ['Landau Levels', Atom],
  ['Signal Processing', Waves], ['Virtual Instruments', Cpu],
  ['Scientific Validation', ShieldCheck], ['Research References', BookOpen],
] as const

function App() {
  const [active, setActive] = useState('Overview')
  const [status, setStatus] = useState('checking')
  const [hall, setHall] = useState<any>(null)
  const [landau, setLandau] = useState<any>(null)
  const [theme, setTheme] = useState('dark')
  const [hallDensity,setHallDensity]=useState('3.0225e15')
  const [hallField,setHallField]=useState('5')
  const [hallFilling,setHallFilling]=useState('2.5')
  const [landauField,setLandauField]=useState('5')
  const [landauMass,setLandauMass]=useState('0.067')

  // Module calculations are triggered only by navigation, not by parameter edits.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetch(`${API}/health`).then(r => r.json()).then(() => setStatus('online')).catch(() => setStatus('offline'))
  }, [])

  async function runHall() {
    const r = await fetch(`${API}/quantum-hall`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({
      density_m2:Number(hallDensity), magnetic_field_t:Number(hallField), filling:Number(hallFilling), effective_mass_ratio:Number(landauMass)
    })})
    setHall(await r.json())
  }
  async function runLandau() {
    const r = await fetch(`${API}/landau`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({
      magnetic_field_t:Number(landauField), effective_mass_ratio:Number(landauMass), max_level:8
    })})
    setLandau(await r.json())
  }

  const panel = () => {
    if (active === 'Corbino Thermal Transport') return <CorbinoPanel />
    if (active === 'Quantum Hall Effect') return <section>
      <div className="title-row"><div><p className="eyebrow">THEORETICAL CALCULATOR</p><h1>Quantum Hall Effect</h1></div><span className="badge">SI constants</span></div>
      <div className="card"><div className="input-grid">
        <label>Sheet density (m⁻²)<input value={hallDensity} onChange={e=>setHallDensity(e.target.value)} type="text"/></label>
        <label>Magnetic field (T)<input value={hallField} onChange={e=>setHallField(e.target.value)} type="number"/></label>
        <label>Filling factor ν<input value={hallFilling} onChange={e=>setHallFilling(e.target.value)} type="number"/></label>
      </div><button className="primary" onClick={runHall}>Calculate</button></div>
      {hall && <div className="metric-grid">
        <Metric label="Calculated filling" value={hall.filling_from_density?.toFixed(4) ?? 'Undefined'} unit="" />
        <Metric label="Hall resistance" value={hall.hall_resistance_kohm?.toFixed(4) ?? 'Undefined'} unit="kΩ" />
        <Metric label="Magnetic length" value={hall.magnetic_length_nm?.toFixed(2) ?? 'Undefined'} unit="nm" />
        <Metric label="Cyclotron energy" value={hall.cyclotron_energy_mev.toFixed(3)} unit="meV" />
      </div>}
      <ScientificNote title="Interpretation" text="Hall resistance is the ideal h/(νe²) value for the entered filling; it is not evidence that a plateau was measured. Compare the density-derived filling ν=nh/(eB) with the entered value. Fractional-state phases are not derived by this single-particle calculator." />
    </section>
    if (active === 'Landau Levels') return <section>
      <div className="title-row"><div><p className="eyebrow">SINGLE-PARTICLE MODEL</p><h1>Landau Levels</h1></div><span className="badge">GaAs example: 0.067 m_e</span></div>
      <div className="card"><div className="input-grid">
        <label>Magnetic field (T)<input value={landauField} onChange={e=>setLandauField(e.target.value)} type="number"/></label>
        <label>Effective-mass ratio m*/mₑ<input value={landauMass} onChange={e=>setLandauMass(e.target.value)} type="number"/></label>
      </div><button className="primary" onClick={runLandau}>Calculate levels</button></div>
      {landau && (landau.quantization_defined ? <><div className="metric-grid"><Metric label="Cyclotron energy" value={landau.cyclotron_energy_mev.toFixed(3)} unit="meV" /><Metric label="Degeneracy" value={landau.degeneracy_per_m2.toExponential(3)} unit="m⁻²"/></div>
      <div className="card"><Plot title="Orbital Landau level energies" x={landau.levels.map((l:any)=>l.n)} y={landau.levels.map((l:any)=>l.orbital_mev)} yLabel="Energy (meV)" /></div></> : <ScientificNote title="No Landau quantization" text={landau.warning} />)}
      <ScientificNote title="Model limits" text="This is a noninteracting single-particle spectrum with a GaAs-like band-mass example and Zeeman splitting. It does not calculate thermal occupations, exchange corrections, disorder broadening, or fractional quantum Hall phases." />
    </section>
    if (active === 'CF Model Validation') return <CFModelValidation />
    if (active === 'Experimental Data Analysis') return <Experimental />
    if (active === 'Signal Processing') return <SignalProcessing />
    if (active === 'Scientific Validation') return <Validation />
    if (active === 'Research References') return <References />
    if (active === 'Virtual Instruments') return <Virtual />
    return <Overview />
  }

  return <div className={`app ${theme}`}>
    <aside>
      <div className="brand"><div className="brand-mark"><Atom size={22}/></div><div><strong>QuantumFlow</strong><span>LAB</span></div></div>
      <nav>{modules.map(([name, Icon]) => <button key={name} className={active===name?'active':''} onClick={()=>setActive(name)}><Icon size={17}/><span>{name}</span></button>)}</nav>
      <div className="developer"><span>DEVELOPER</span><strong>Muhammad Farhan</strong><small>BS Physics · UAF</small></div>
    </aside>
    <main>
      <header><button className="ghost" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?'☀':'☾'} Theme</button><div className={`api-status ${status}`}><i/>API {status}</div></header>
      <div className="content">{panel()}</div>
    </main>
  </div>
}

function Metric({label,value,unit}:{label:string,value:string,unit:string}) { return <div className="metric"><span>{label}</span><strong>{value}</strong><small>{unit}</small></div>}
function ScientificNote({title,text}:{title:string,text:string}) { return <div className="scientific-note"><ShieldIcon/><div><h3>{title}</h3><p>{text}</p></div></div>}
function ShieldIcon(){return <ShieldCheck size={18}/>}

function CorbinoPanel(){
  const [result,setResult]=useState<any>(null)
  const [convergence,setConvergence]=useState<any>(null)
  const [ri,setRi]=useState('80')
  const [ro,setRo]=useState('240')
  const [tb,setTb]=useState('35')
  const [te,setTe]=useState('80')
  const [power,setPower]=useState('0.257364078064')
  const [k,setK]=useState('1e-9')
  const [heat,setHeat]=useState('1e-10')
  async function run(){
    const body={inner_radius_um:Number(ri),outer_radius_um:Number(ro),bath_temperature_mk:Number(tb),electron_temperature_mk:Number(te),heating_power_nw:Number(power),sheet_conductivity_w_k:Number(k),heat_capacity_j_k:Number(heat)}
    const [profileResponse,convergenceResponse]=await Promise.all([
      fetch(`${API}/corbino`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),
      fetch(`${API}/corbino/convergence`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    ])
    setResult(profileResponse.ok?await profileResponse.json():null)
    setConvergence(convergenceResponse.ok?await convergenceResponse.json():null)
  }
  return <section><div className="title-row"><div><p className="eyebrow">THEORETICAL MODEL · NOT FQH MANY-BODY THEORY</p><h1>Corbino Thermal Transport</h1></div><span className="badge">Sheet conductivity</span></div>
    <div className="card"><div className="input-grid">
      <label>Inner radius (µm)<input value={ri} onChange={e=>setRi(e.target.value)} type="number"/></label>
      <label>Outer radius (µm)<input value={ro} onChange={e=>setRo(e.target.value)} type="number"/></label>
      <label>Bath temperature (mK)<input value={tb} onChange={e=>setTb(e.target.value)} type="number"/></label>
      <label>Electron temperature (mK)<input value={te} onChange={e=>setTe(e.target.value)} type="number"/></label>
      <label>Heating power (nW)<input value={power} onChange={e=>setPower(e.target.value)} type="number"/></label>
      <label>Sheet conductivity κ₂D (W/K)<input value={k} onChange={e=>setK(e.target.value)} type="number"/></label>
      <label>Heat capacity (J/K)<input value={heat} onChange={e=>setHeat(e.target.value)} type="text"/></label>
    </div><button className="primary" onClick={run}>Calculate profile</button></div>
    {result&&<>
      <div className="metric-grid">
        <Metric label="Thermal conductance" value={result.conductance_w_k.toExponential(3)} unit="W/K"/>
        <Metric label="Input P/ΔT" value={result.conductance_implied_by_input_power_w_k.toExponential(3)} unit="W/K"/>
        <Metric label="Relaxation time" value={result.tau_s.toExponential(3)} unit="s"/>
        <Metric label="Energy error" value={(result.energy_error*100).toFixed(3)} unit="%"/>
        <Metric label="Boundary model" value={result.model_consistent?'Consistent':'Mismatch'} unit="P = KΔT"/>
      </div>
      <div className="card"><Plot title="Radial temperature profile" x={result.radii_um} y={result.numerical_temperature_mk} y2={result.analytical_temperature_mk} yLabel="Temperature (mK)"/></div>
    </>}
    {convergence&&<div className="card"><h3>Numerical convergence</h3><p>{convergence.resolutions.map((r:any)=>`${r.nodes} nodes: ${r.max_profile_error_k.toExponential(3)} K`).join(' · ')}</p></div>}
    {result&&<button className="secondary" onClick={()=>downloadCsv('corbino_profile.csv',['radius_um','numerical_temperature_mk','analytical_temperature_mk'],result.radii_um.map((v:number,i:number)=>[v,result.numerical_temperature_mk[i],result.analytical_temperature_mk[i]]))}>Download profile CSV</button>}
    <ScientificNote title="Model and limitations" text="The fixed-boundary solution is T(r)=T_i+(T_o−T_i)ln(r/r_i)/ln(r_o/r_i), with K=2πκ₂D/ln(r_o/r_i). Input power is checked against K(T_i−T_o), not used as a second independent boundary condition. The radial heat flow per circumference is in W/m. This ideal homogeneous-sheet model does not include the geometry correction or extraction procedure of a specific experiment and does not predict FQH state properties."/>
  </section>
}

function CFModelValidation(){
  const [result,setResult]=useState<any>(null)
  const [mass,setMass]=useState('3')
  const [density,setDensity]=useState('2.3e15')
  const [p,setP]=useState('0')
  async function run(){
    const body={effective_mass_ratio:Number(mass),electron_density_m2:Number(density),temperatures_mk:[20,30,40,50,60,80],scattering_parameter:Number(p)}
    const r=await fetch(`${API}/research-reproduction/synthetic-cf`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    setResult(r.ok?await r.json():null)
  }
  return <section><div className="title-row"><div><p className="eyebrow">THEORETICAL EQUATION · SYNTHETIC INPUTS · NO EXPERIMENTAL REPRODUCTION</p><h1>Composite-Fermion Model Validation</h1></div><span className="badge warning">Raw traces not downloaded</span></div>
    <div className="card prose"><h3>Nature Communications 2023 context</h3><p>The paper estimated a composite-fermion effective-mass range of approximately 2–4 mₑ at ν=5/2. This is a published result, not a result calculated or reproduced by this app.</p><h3>Verified dataset provenance</h3><p>A public Borealis dataset was identified: <em>Specific heat data in GaAs/AlGaAs at 5/2 filling fraction: 20201115 data set</em>, DOI 10.5683/SP3/RANY6H, author Matei Petrescu, license CC BY-NC 4.0. The source lists 601 files, including 570 Zurich raw traces and 30 metadata/info files. Only the readme and one metadata file are present locally; no raw trace has been reduced, so Figure 2 C/T and entropy are not reproduced.</p></div>
    <div className="card"><h3>Synthetic C/T validation</h3><div className="input-grid"><label>m*/mₑ<input value={mass} onChange={e=>setMass(e.target.value)} type="number"/></label><label>Electron density (m⁻²)<input value={density} onChange={e=>setDensity(e.target.value)} type="text"/></label><label>Scattering parameter p_CF<input value={p} onChange={e=>setP(e.target.value)} type="number"/></label></div><button className="primary" onClick={run}>Calculate synthetic model</button>{result&&<><p><strong>Data class:</strong> {result.data_class}</p><p>γ_CF = {result.gamma_j_k2_per_electron.toExponential(4)} J·K⁻² per electron</p><Plot title="Synthetic C/T per electron versus temperature" x={result.temperature_mk} y={result.ct_j_k2_per_electron} yLabel="C/T (J·K⁻² per electron)"/><button className="secondary" onClick={()=>downloadCsv('synthetic_composite_fermion_ct.csv',['temperature_mk','ct_j_k2_per_electron','data_class'],result.temperature_mk.map((v:number,i:number)=>[v,result.ct_j_k2_per_electron[i],result.data_class]))}>Download synthetic CSV</button><ScientificNote title="No experimental claim" text={result.warning}/></>}</div>
  </section>
}

function Overview() {return <section><p className="eyebrow">QUANTUM TRANSPORT RESEARCH WORKBENCH</p><h1>Scientific Overview</h1><p className="lede">A research-oriented prototype for quantum transport equations, low-temperature model fitting, and transparent scientific analysis.</p><div className="metric-grid"><Metric label="Core modules" value="10" unit="workspace areas"/><Metric label="Physics API" value="5" unit="model endpoints"/><Metric label="Published context" value="20–150" unit="mK in related Corbino study"/><Metric label="Affiliation" value="Independent" unit="prototype"/></div><div className="card"><h3>Research context</h3><p>Models are inspired by published condensed-matter work but are not affiliated with or endorsed by McGill University or Professor Gervais.</p></div></section>}

function Experimental() {
  const [message,setMessage]=useState('Upload CSV, TSV, TXT, or JSON. Data stays in memory only.')
  const [preview,setPreview]=useState<any>(null)
  const [linear,setLinear]=useState<any>(null)
  const [relaxation,setRelaxation]=useState<any>(null)
  const [xText,setXText]=useState('')
  const [yText,setYText]=useState('')
  const [timeText,setTimeText]=useState('')
  const [tempText,setTempText]=useState('')
  const [bathK,setBathK]=useState('0.035')
  const [initialK,setInitialK]=useState('0.080')
  async function upload(file?:File){
    if(!file)return
    const fd=new FormData();fd.append('file',file)
    const r=await fetch(`${API}/upload`,{method:'POST',body:fd})
    const d=await r.json()
    if(r.ok){setPreview(d);setMessage(`Preview: ${d.rows} rows, ${d.columns.length} columns, ${d.missing_values} missing values, ${d.duplicate_rows} duplicate rows`)}
    else setMessage(d.detail||'Upload failed')
  }
  async function runLinear(){
    const x=xText.split(',').map(v=>Number(v.trim())).filter(Number.isFinite)
    const y=yText.split(',').map(v=>Number(v.trim())).filter(Number.isFinite)
    if(x.length<2||x.length!==y.length){setMessage('Linear fit requires equal x and y arrays with at least two values.');return}
    const r=await fetch(`${API}/analysis/linear`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({x,y})})
    const d=await r.json();setLinear(d.detail?null:d)
  }
  async function runRelaxation(){
    const time_s=timeText.split(',').map(v=>Number(v.trim())).filter(Number.isFinite)
    const temperature_k=tempText.split(',').map(v=>Number(v.trim())).filter(Number.isFinite)
    if(time_s.length<4||time_s.length!==temperature_k.length){setMessage('Relaxation fit requires equal arrays with at least four values.');return}
    const r=await fetch(`${API}/analysis/relaxation`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({time_s,temperature_k,bath_k:Number(bathK),initial_k:Number(initialK)})})
    const d=await r.json();setRelaxation(d.detail?null:d)
  }
  return <section>
    <p className="eyebrow">EXPERIMENTAL WORKSPACE</p><h1>Experimental Data Analysis</h1>
    <div className="card upload"><FlaskConical/><h3>Dataset upload</h3><input type="file" accept=".csv,.txt,.tsv,.json" onChange={e=>upload(e.target.files?.[0])}/><p>{message}</p></div>
    {preview&&<><div className="card prose"><h3>Preview</h3><p>Columns: {preview.columns.join(', ')}</p><p>Missing values: {preview.missing_values} · Duplicate rows: {preview.duplicate_rows} · Invalid numeric values: {preview.invalid_numeric_values}</p>{preview.preview.length>0&&<table><thead><tr>{preview.columns.map((c:string)=><th key={c}>{c}</th>)}</tr></thead><tbody>{preview.preview.slice(0,5).map((row:any,i:number)=><tr key={i}>{preview.columns.map((c:string)=><td key={c}>{String(row[c]??'')}</td>)}</tr>)}</tbody></table>}</div>
    <div className="card"><h3>Linear regression</h3><div className="input-grid"><label>x values<input value={xText} onChange={e=>setXText(e.target.value)} placeholder="0,1,2,3"/></label><label>y values<input value={yText} onChange={e=>setYText(e.target.value)} placeholder="2,5,8,11"/></label></div><button className="primary" onClick={runLinear}>Run fit</button>{linear&&<><p>Slope {linear.slope.toPrecision(6)} · intercept {linear.intercept.toPrecision(6)} · R² {linear.r_squared.toPrecision(6)} · RMSE {linear.rmse.toPrecision(6)}</p><button className="secondary" onClick={()=>downloadCsv('linear_fit.csv',['x','y','residual'],xText.split(',').map(v=>Number(v.trim())).map((v,i)=>[v,yText.split(',').map(q=>Number(q.trim()))[i],linear.residuals[i]]))}>Download fit CSV</button></>}</div>
    <div className="card"><h3>Thermal relaxation fit</h3><div className="input-grid"><label>Time (s)<input value={timeText} onChange={e=>setTimeText(e.target.value)} placeholder="0,1,2,5,10"/></label><label>Temperature (K)<input value={tempText} onChange={e=>setTempText(e.target.value)} placeholder="0.08,0.071,..."/></label><label>Bath temperature T_b (K)<input value={bathK} onChange={e=>setBathK(e.target.value)} type="number"/></label><label>Initial temperature at first sample T₀ (K)<input value={initialK} onChange={e=>setInitialK(e.target.value)} type="number"/></label></div><button className="primary" onClick={runRelaxation}>Fit single-exponential relaxation</button>{relaxation&&<><p>τ = {relaxation.tau_s.toPrecision(6)} s ± {relaxation.tau_uncertainty_s.toPrecision(6)} s · RMSE {relaxation.rmse_k.toPrecision(6)} K · Poorly constrained: {String(relaxation.poorly_constrained)}</p><button className="secondary" onClick={()=>downloadCsv('relaxation_fit.csv',['time_s','temperature_k','fitted_temperature_k','residual_k'],timeText.split(',').map(v=>Number(v.trim())).map((v,i)=>[v,tempText.split(',').map(q=>Number(q.trim()))[i],relaxation.fitted_temperature_k[i],relaxation.residuals_k[i]]))}>Download fit CSV</button></>}</div></>}
    <ScientificNote title="Data handling" text="Uploaded data is parsed in memory for preview. No automatic measurement removal or baseline correction is performed." />
  </section>
}

function SignalProcessing(){const [result,setResult]=useState<any>(null);async function run(){const n=512,x=Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*25*i/1000)+0.25*Math.sin(2*Math.PI*120*i/1000)+0.15*Math.sin(i*1.73));const r=await fetch(`${API}/signal-processing`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sample_rate_hz:1000,values:x})});setResult(await r.json())}return <section><p className="eyebrow">SYNTHETIC BENCHMARK</p><h1>Signal Processing</h1><button className="primary" onClick={run}>Run benchmark</button>{result&&<><div className="metric-grid"><Metric label="Smoothing residual / signal" value={result.smoothing_residual_to_signal_ratio_db?.toFixed(2) ?? 'Undefined'} unit="dB · filter-dependent, not SNR"/><Metric label="Baseline slope" value={result.baseline_drift_per_second.toExponential(3)} unit="signal units/s"/></div><div className="card"><Plot title="Synthetic frequency spectrum" x={result.fft_frequencies_hz} y={result.fft_magnitude} yLabel="Unnormalized FFT magnitude" /></div><ScientificNote title="Signal diagnostic" text={result.diagnostic_warning}/><button className="secondary" onClick={()=>downloadCsv('synthetic_spectrum.csv',['frequency_hz','fft_magnitude'],result.fft_frequencies_hz.map((v:number,i:number)=>[v,result.fft_magnitude[i]]))}>Download spectrum CSV</button></>}</section>}

function Validation(){return <section><p className="eyebrow">SCOPE AND LIMITATIONS</p><h1>Scientific Validation</h1><div className="card"><table><thead><tr><th>Calculation</th><th>Validation scope</th><th>Status</th></tr></thead><tbody><tr><td>Quantum Hall relations</td><td>Analytical formula checks</td><td><span className="badge">Tested</span></td></tr><tr><td>Landau levels</td><td>Noninteracting single-particle model</td><td><span className="badge">Tested</span></td></tr><tr><td>Corbino boundaries</td><td>Finite-volume convergence vs. analytic profile</td><td><span className="badge">Tested</span></td></tr><tr><td>Published-data reconstruction</td><td>Raw-trace C/T and entropy analysis</td><td><span className="badge warning">Not performed</span></td></tr></tbody></table><p>“Tested” refers to automated model/implementation checks, not independent experimental validation.</p></div></section>}
function References(){return <section><p className="eyebrow">SOURCE MAP</p><h1>Research References</h1><div className="card prose"><ul><li><strong>Petrescu et al.</strong>, <em>Large composite fermion effective mass at filling factor 5/2</em>, Nature Communications 14, 7250 (2023), 10.1038/s41467-023-42986-w.</li><li><strong>Boivin et al.</strong>, <em>Bulk Thermal Conductance of the 5/2 and 7/3 Fractional Quantum Hall States in the Corbino Geometry</em>, arXiv:2509.09588.</li><li><strong>Vijayakrishnan et al.</strong>, Physical Review Letters 120, 136801 (2018), 10.1103/PhysRevLett.120.136801.</li></ul></div></section>}
function Virtual(){const [log,setLog]=useState('Simulated instrument idle. No physical equipment connected.');return <section><p className="eyebrow">MOCK LAB CONTROL</p><h1>Virtual Instruments</h1><div className="metric-grid"><Metric label="Magnet" value="0.000" unit="T simulated"/><Metric label="Mixing chamber" value="35" unit="mK simulated"/><Metric label="Lock-in" value="Idle" unit="simulated"/></div><div className="card"><button className="primary" onClick={()=>setLog('Simulated 0–5 T sweep started. 5 points logged. No external I/O.')}>Start magnetic-field sweep</button><button className="secondary" onClick={()=>setLog('Stop requested. No physical equipment is connected.')}>Stop</button><pre>{log}</pre></div></section>}

export default App
