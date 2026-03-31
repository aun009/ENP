import { useRef, useEffect, useState, useCallback } from 'react';
import { processImage } from '../services/api';
import { useStore } from '../store/useStore';
import ResultPanel from '../components/ResultPanel';
import PipelineSteps from '../components/PipelineSteps';
import EnhancementComparison from '../components/EnhancementComparison';

function CameraPanel({ onCapture, processing }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState('');

  useEffect(() => { startCam(); return () => streamRef.current?.getTracks().forEach(t => t.stop()); }, []);

  async function startCam() {
    setCamErr('');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = s;
      if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play(); }
      setCamOn(true);
    } catch { setCamErr('Camera unavailable — use file upload.'); setCamOn(false); }
  }

  function capture() {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0);
    onCapture(canvasRef.current.toDataURL('image/jpeg', 0.9));
  }

  function handleFile(e) {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => onCapture(ev.target.result);
    r.readAsDataURL(f);
    e.target.value = '';
  }

  return (
    <div className="panel overflow-hidden flex flex-col mx-auto w-full max-w-4xl" style={{ border: '1px solid var(--border)' }}>
      {/* Title bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full blink" style={{ background: camOn ? 'var(--green)' : 'var(--red)' }} />
          <span className="text-xs font-black uppercase tracking-widest text-white">
            {camOn ? 'Live Feed · Active' : 'Camera Offline'}
          </span>
        </div>
        <span className="text-xs font-mono font-bold" style={{ color: 'var(--cyan)' }}>NEURAL CHARACTER RECOGNITION</span>
      </div>

      {/* Video */}
      <div className="relative bg-black overflow-hidden m-4 rounded-lg" style={{ aspectRatio: '16/9', border: '1px solid #1a2d4a' }}>
        {camOn ? (
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--border)" strokeWidth="1.5">
              <path d="M23 7 16 12 23 17V7zM1 5h11a2 2 0 012 2v10a2 2 0 01-2 2H1a2 2 0 01-2-2V7a2 2 0 012-2z" />
            </svg>
            <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text2)' }}>{camErr}</p>
            <button onClick={startCam} className="btn btn-cyan text-xs px-4 py-2">Retry Camera</button>
          </div>
        )}

        {/* Processing overlay */}
        {processing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 scan-anim" style={{ background: 'rgba(6,11,20,0.85)', position: 'absolute' }}>
            <div className="w-12 h-12 rounded-full border-[3px] border-t-transparent animate-spin" style={{ borderColor: 'var(--cyan)', borderTopColor: 'transparent' }} />
            <p className="text-sm font-black uppercase tracking-widest" style={{ color: 'var(--cyan)', textShadow: '0 0 10px rgba(0,212,255,0.5)' }}>Analyzing Plate Data…</p>
          </div>
        )}

        {/* Corner brackets overlay */}
        {camOn && (
          <>
            <div className="absolute top-4 left-4 w-10 h-10" style={{ borderTop: '3px solid var(--cyan)', borderLeft: '3px solid var(--cyan)', opacity: 0.8 }} />
            <div className="absolute top-4 right-4 w-10 h-10" style={{ borderTop: '3px solid var(--cyan)', borderRight: '3px solid var(--cyan)', opacity: 0.8 }} />
            <div className="absolute bottom-4 left-4 w-10 h-10" style={{ borderBottom: '3px solid var(--cyan)', borderLeft: '3px solid var(--cyan)', opacity: 0.8 }} />
            <div className="absolute bottom-4 right-4 w-10 h-10" style={{ borderBottom: '3px solid var(--cyan)', borderRight: '3px solid var(--cyan)', opacity: 0.8 }} />
            <div className="absolute top-6 left-6 flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" style={{ boxShadow: '0 0 8px red' }}></span>
              <span className="text-white font-mono font-bold text-xs tracking-wider" style={{ textShadow: '0 1px 3px black' }}>REC</span>
            </div>
          </>
        )}
      </div>

      {/* Controls */}
      <div className="flex gap-4 p-4 pt-0">
        <button onClick={capture} disabled={!camOn || processing} className="btn btn-cyan flex-1 justify-center py-4 text-sm tracking-widest">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3"/><path d="M5 7H3a2 2 0 00-2 2v9a2 2 0 002 2h18a2 2 0 002-2V9a2 2 0 00-2-2h-2l-2-3H9L7 7z"/>
          </svg>
          {processing ? 'COMPUTING DATA…' : 'CAPTURE VEHICLE'}
        </button>
        <label className="btn btn-ghost cursor-pointer py-4 px-6">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
          </svg>
          UPLOAD IMAGE
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

export default function ScannerPage() {
  const [processing, setProcessing] = useState(false);
  const [steps, setSteps] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const { setScanResult, addHistory, scanResult, clearScan, openChallan } = useStore();

  const runPipeline = useCallback(async (imageData) => {
    clearScan(); setSteps(null); setProcessing(true);
    setCapturedImage(imageData);
    try {
      const result = await processImage(imageData);
      if (result.success) {
        setSteps(result.steps);
        const entry = { ...result, timestamp: new Date().toISOString() };
        setScanResult(entry);
        addHistory(entry);
      }
    } catch (err) { console.error(err); }
    finally { setProcessing(false); }
  }, [clearScan, setScanResult, addHistory]);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-4 max-w-7xl mx-auto w-full">
        <div className="flex flex-col">
          <h2 className="text-xl font-black text-white tracking-widest uppercase">
            ACTIVE <span style={{ color: 'var(--cyan)' }}>PATROL SCAN</span>
          </h2>
          <p className="text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--text2)', fontSize: '0.65rem' }}>
            UPLINK STATUS: SECURE HIGH-BANDWIDTH
          </p>
        </div>
        
        {/* Right side header actions */}
        <div className="flex items-center gap-3">
          {scanResult && (
            <div className="px-3 py-1 mr-4 rounded flex items-center gap-2 border" style={{ background: 'rgba(0,255,136,0.1)', borderColor: 'rgba(0,255,136,0.3)' }}>
              <span className="text-[10px] font-bold tracking-widest text-[#00ff88]">TARGET VERIFIED</span>
            </div>
          )}

          {!scanResult && (
            <button className="btn btn-ghost !text-[10px] px-3 py-1.5 opacity-0 cursor-default">SPACE</button>
          )}

          {scanResult && (
            <>
              <button onClick={() => { clearScan(); setSteps(null); setCapturedImage(null); }} className="btn btn-ghost !text-[10px] px-4 py-2 border-cyan-500/30 hover:border-cyan-500/60" style={{ color: 'var(--cyan)' }}>
                <svg width="12" height="12" className="mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.5"/></svg>
                INITIATE NEW PATROL SCAN
              </button>
              <button onClick={() => window.print()} className="btn btn-ghost !text-[10px] px-4 py-2">
                <svg width="12" height="12" className="mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/></svg>
                PRINT DOSSIER
              </button>
              <button onClick={openChallan} className="btn btn-cyan !text-[10px] px-4 py-2 hover:bg-cyan-500/20 text-white border-cyan-500">
                <svg width="12" height="12" className="mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
                SUMMON CHALLAN PANEL
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main layout toggle */}
      <div className="max-w-7xl mx-auto w-full">
        {!scanResult ? (
          <div className="flex flex-col items-center justify-center space-y-6 animate-fade-in w-full">
            <CameraPanel onCapture={runPipeline} processing={processing} />
            {steps && (
              <div className="w-full max-w-4xl mx-auto">
                <PipelineSteps steps={steps} />
              </div>
            )}
          </div>
        ) : (
          <div className="animate-fade-in w-full space-y-6">
            <EnhancementComparison result={scanResult} capturedImage={capturedImage} />
            <ResultPanel result={scanResult} />
          </div>
        )}
      </div>
    </div>
  );
}
