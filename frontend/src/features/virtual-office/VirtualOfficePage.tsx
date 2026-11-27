import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Home, ListChecks } from 'lucide-react';
import { useDirectorMenus, useOfficeSnapshot, type StaffSnapshot } from '../director/api';
import type { Focus } from './Building';
import { OfficeFallback2D } from './OfficeFallback2D';
import { OfficePanel, SimulationBadge, StatusLegend } from './OfficePanels';
import { FLOOR_LEVELS, QUALITY, roomsOf, STATIONS, stationOf, type RoomDef } from './officeConfig';
import { autoMode, detectWebGL, rememberMode, usePageHidden, usePrefersReducedMotion, type ViewMode } from './signals';

const OfficeScene = lazy(() => import('./OfficeScene'));

const MODES: Array<{ id: ViewMode; label: string }> = [
  { id: 'high', label: 'Tinggi' }, { id: 'balanced', label: 'Seimbang' }, { id: 'lite', label: 'Ringan' }, { id: '2d', label: '2D' },
];

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function floorOfFocus(focus: Focus): number | null {
  if (focus.level === 'floor' || focus.level === 'room') return focus.floor;
  if (focus.level === 'staff') return stationOf(focus.code)?.floor ?? null;
  return null;
}

export function VirtualOfficePage() {
  const snapshot = useOfficeSnapshot(5000);
  const catalog = useDirectorMenus();
  const reduced = usePrefersReducedMotion();
  const hidden = usePageHidden();
  const [mode, setMode] = useState<ViewMode>(() => autoMode());
  const [reason, setReason] = useState<string | null>(() => (detectWebGL() ? null : 'WebGL tidak tersedia di perangkat ini, sehingga tampilan 2D dipakai.'));
  const [focus, setFocus] = useState<Focus>({ level: 'building' });
  const [sheet, setSheet] = useState(true);
  const [legend, setLegend] = useState(false);

  const staff = useMemo(() => new Map<string, StaffSnapshot>((snapshot.data?.staff ?? []).map(person => [person.code, person])), [snapshot.data]);
  const menus = catalog.data?.menus ?? [];
  const floor = floorOfFocus(focus);

  const back = useCallback(() => {
    setFocus(current => {
      if (current.level === 'staff') { const level = stationOf(current.code)?.floor; return level ? { level: 'floor', floor: level } : { level: 'building' }; }
      if (current.level === 'room') return { level: 'floor', floor: current.floor };
      return { level: 'building' };
    });
  }, []);
  const pickFloor = useCallback((level: number) => setFocus({ level: 'floor', floor: level }), []);
  const pickRoom = useCallback((room: RoomDef) => {
    setFocus(current => (current.level === 'building' ? { level: 'floor', floor: room.floor } : { level: 'room', floor: room.floor, roomId: room.id }));
  }, []);
  const pickStaff = useCallback((code: string) => setFocus({ level: 'staff', code }), []);
  const selectCamera = useCallback((level: Focus['level']) => {
    setFocus(current => {
      const at = floorOfFocus(current) ?? 5;
      if (level === 'building') return { level: 'building' };
      if (level === 'floor') return { level: 'floor', floor: at };
      if (level === 'room') {
        if (current.level === 'room') return current;
        const first = roomsOf(at)[0];
        return first ? { level: 'room', floor: at, roomId: first.id } : { level: 'floor', floor: at };
      }
      if (current.level === 'staff') return current;
      const person = STATIONS.find(station => station.floor === at);
      return person ? { level: 'staff', code: person.code } : { level: 'floor', floor: at };
    });
  }, []);
  const changeMode = (next: ViewMode) => { rememberMode(next); setMode(next); if (next !== '2d') setReason(null); };
  const fallback = useCallback((why: string) => { setMode('2d'); setReason(why); }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') back(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back]);

  if (snapshot.isError) {
    return <div role="alert" className="p-6 text-sm text-red-300">Snapshot kantor tidak dapat dimuat. Pastikan backend lokal aktif dan sesi Direktur masih berlaku.</div>;
  }

  const panel = (
    <OfficePanel snapshot={snapshot.data} menus={menus} focus={focus} onFloor={pickFloor} onRoom={pickRoom} onStaff={pickStaff} onBack={back} />
  );

  if (mode === '2d') {
    return (
      <div className="relative h-full">
        <Toolbar mode={mode} onMode={changeMode} notice={snapshot.data?.notice} />
        <div className="h-full pt-12"><OfficeFallback2D snapshot={snapshot.data} menus={menus} focus={focus} reason={reason}
          onFloor={pickFloor} onRoom={pickRoom} onStaff={pickStaff} onBack={back} /></div>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[420px] overflow-hidden bg-[#06101f]">
      {/* Wadah ini membentuk konteks tumpukan sendiri agar label 3D tidak menimpa panel dan toolbar. */}
      <div className="absolute inset-0 z-0">
      <SceneBoundary onError={() => fallback('Tampilan 3D gagal dimuat, sehingga tampilan 2D dipakai.')}>
        <Suspense fallback={<div role="status" className="absolute inset-0 grid place-items-center text-sm text-slate-300">Memuat Virtual AI Office 3D…</div>}>
          <OfficeScene quality={QUALITY[mode]} reduced={reduced} paused={hidden} focus={focus} staff={staff}
            onPickFloor={pickFloor} onPickRoom={pickRoom} onPickStaff={pickStaff}
            onContextLost={() => fallback('Konteks grafis terputus, sehingga tampilan 2D dipakai.')} />
        </Suspense>
      </SceneBoundary>
      </div>

      <Toolbar mode={mode} onMode={changeMode} notice={snapshot.data?.notice} camera={focus.level} onCamera={selectCamera} />

      <nav aria-label="Pilih lantai" className="absolute left-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5">
        <button type="button" aria-label="Tampilan gedung" onClick={() => setFocus({ level: 'building' })}
          className={`grid h-10 w-10 place-items-center rounded-lg border text-[#f1d98f] backdrop-blur ${focus.level === 'building' ? 'border-[#d4af37] bg-[#d4af37]/25' : 'border-white/20 bg-[#06101f]/70'}`}><Home className="h-4 w-4" /></button>
        {FLOOR_LEVELS.map(level => (
          <button key={level} type="button" aria-label={`Lantai ${level}`} aria-pressed={floor === level} onClick={() => pickFloor(level)}
            className={`grid h-10 w-10 place-items-center rounded-lg border text-sm font-bold backdrop-blur ${floor === level ? 'border-[#d4af37] bg-[#d4af37]/25 text-[#f1d98f]' : 'border-white/20 bg-[#06101f]/70 text-slate-200'}`}>{level}</button>
        ))}
      </nav>

      <aside aria-label="Detail kantor"
        className="absolute inset-x-0 bottom-0 z-10 max-h-[46%] overflow-y-auto rounded-t-2xl border-t border-[#d4af37]/40 bg-[#06101f]/[0.95] p-4 backdrop-blur lg:inset-x-auto lg:bottom-4 lg:right-4 lg:top-16 lg:max-h-none lg:w-80 lg:rounded-2xl lg:border">
        <button type="button" onClick={() => setSheet(value => !value)} aria-expanded={sheet} className="mb-2 flex w-full items-center justify-center text-slate-400 lg:hidden">
          {sheet ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}<span className="ml-1 text-[11px]">{sheet ? 'Sembunyikan detail' : 'Tampilkan detail'}</span>
        </button>
        <div className={sheet ? '' : 'hidden lg:block'}>{panel}</div>
        <button type="button" onClick={() => setLegend(value => !value)} aria-expanded={legend} className="mt-3 flex items-center gap-1 text-[11px] text-slate-400 hover:text-white">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> 14 status {legend ? '▲' : '▼'}
        </button>
        {legend && <div className="mt-2"><StatusLegend /></div>}
      </aside>
    </div>
  );
}

const CAMERA_MODES: Array<{ id: Focus['level']; label: string }> = [
  { id: 'building', label: 'Building View' }, { id: 'floor', label: 'Floor View' }, { id: 'room', label: 'Room View' }, { id: 'staff', label: 'Staff View' },
];

function Toolbar({ mode, onMode, notice, camera, onCamera }: {
  mode: ViewMode; onMode: (mode: ViewMode) => void; notice?: string; camera?: Focus['level']; onCamera?: (level: Focus['level']) => void;
}) {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-[#06101f]/90 to-transparent px-3 py-2">
      <div className="flex items-center gap-2">
        <h1 className="text-sm font-bold tracking-[0.16em] text-[#e7c978]">VIRTUAL AI OFFICE</h1>
        <SimulationBadge notice={notice} />
      </div>
      {camera && onCamera && (
        <div role="group" aria-label="Mode kamera" className="order-last flex w-full overflow-hidden rounded-lg border border-white/20 bg-[#06101f]/80 text-[11px] sm:order-none sm:w-auto">
          {CAMERA_MODES.map(item => (
            <button key={item.id} type="button" aria-pressed={camera === item.id} onClick={() => onCamera(item.id)}
              className={`flex-1 whitespace-nowrap px-2.5 py-1.5 sm:flex-none ${camera === item.id ? 'bg-[#d4af37] font-semibold text-[#06101f]' : 'text-slate-200 hover:bg-white/10'}`}>{item.label}</button>
          ))}
        </div>
      )}
      <div role="group" aria-label="Mode tampilan" className="flex overflow-hidden rounded-lg border border-white/20 bg-[#06101f]/80 text-[11px]">
        {MODES.map(item => (
          <button key={item.id} type="button" aria-pressed={mode === item.id} onClick={() => onMode(item.id)}
            className={`px-2.5 py-1.5 ${mode === item.id ? 'bg-[#d4af37] font-semibold text-[#06101f]' : 'text-slate-200 hover:bg-white/10'}`}>{item.label}</button>
        ))}
      </div>
    </div>
  );
}
