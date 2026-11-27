import { Link } from 'react-router-dom';
import { ChevronRight, FlaskConical } from 'lucide-react';
import type { DirectorMenu, OfficeSnapshot, StaffSnapshot } from '../director/api';
import type { Focus } from './Building';
import { ROOMS, roomsOf, stationOf, type RoomDef } from './officeConfig';
import { STATUS_ORDER, statusIconUrl, visualFor } from './statusVisuals';
import { sinceLabel } from './signals';

export function StatusChip({ status }: { status: string }) {
  const visual = visualFor(status);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium"
      style={{ borderColor: visual.color + '99', color: visual.color, background: visual.color + '1a' }}>
      <img src={statusIconUrl(status)} alt="" width={14} height={14} />
      {visual.known ? status : 'Status tidak dikenal'}
    </span>
  );
}

export function SimulationBadge({ notice }: { notice?: string }) {
  return (
    <span title={notice} className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/70 bg-[#d4af37]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#f1d98f]">
      <FlaskConical className="h-3 w-3" aria-hidden="true" /> Simulasi
    </span>
  );
}

export function StatusLegend() {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
      {STATUS_ORDER.map((status, index) => (
        <li key={status} className="flex items-center gap-1.5 text-[11px] text-slate-300">
          <img src={statusIconUrl(status)} alt="" width={16} height={16} />
          <span className="text-slate-500">{index + 1}</span>{status}
        </li>
      ))}
    </ul>
  );
}

const rowClass = 'flex w-full items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:border-[#d4af37]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

function StaffRow({ person, onPick }: { person: StaffSnapshot; onPick: (code: string) => void }) {
  return (
    <button type="button" className={rowClass} onClick={() => onPick(person.code)}>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] text-[#e7c978]">{person.code}</span>
        <span className="block truncate text-sm font-medium text-white">{person.name}</span>
      </span>
      <StatusChip status={person.status} />
    </button>
  );
}

type PanelProps = {
  snapshot?: OfficeSnapshot;
  menus: DirectorMenu[];
  focus: Focus;
  onFloor: (level: number) => void;
  onRoom: (room: RoomDef) => void;
  onStaff: (code: string) => void;
  onBack: () => void;
};

export function OfficePanel({ snapshot, menus, focus, onFloor, onRoom, onStaff, onBack }: PanelProps) {
  const staff = snapshot?.staff ?? [];
  const floors = snapshot?.floors ?? [];
  if (!snapshot) return <p className="text-sm text-slate-400" role="status">Memuat snapshot kantor…</p>;

  if (focus.level === 'building') {
    return (
      <div className="space-y-3">
        <Heading kicker="Gedung" title="Tactical AI Office" note="5 lantai · 13 personel AI · Kantor Direktur di Lantai 5" />
        <ul className="space-y-2">
          {floors.map(floor => {
            const people = staff.filter(person => person.floor === floor.level);
            return (
              <li key={floor.level}>
                <button type="button" className={rowClass} onClick={() => onFloor(floor.level)}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#d4af37]/15 text-sm font-bold text-[#f1d98f]">{floor.level}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{floor.name}</span>
                    <span className="block text-[11px] text-slate-400">{people.length} personel AI</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-[11px] leading-relaxed text-slate-500">Ketuk lantai, ruangan atau karakter pada gedung, atau pilih dari daftar ini. Geser untuk memutar, cubit atau gulir untuk zoom.</p>
      </div>
    );
  }

  if (focus.level === 'floor') {
    const floor = floors.find(item => item.level === focus.floor);
    return (
      <div className="space-y-3">
        <Heading kicker={`Lantai ${focus.floor}`} title={floor?.name ?? ''} onBack={onBack} backLabel="Gedung" />
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ruangan</h3>
        <div className="flex flex-wrap gap-1.5">
          {roomsOf(focus.floor).map(room => (
            <button key={room.id} type="button" onClick={() => onRoom(room)}
              className="rounded-md border border-white/15 px-2 py-1 text-[11px] text-slate-200 hover:border-[#d4af37]/60">{room.name}</button>
          ))}
        </div>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Personel AI</h3>
        <div className="space-y-2">{staff.filter(person => person.floor === focus.floor).map(person => <StaffRow key={person.code} person={person} onPick={onStaff} />)}</div>
        {focus.floor === 5 && <p className="text-[11px] text-slate-500">Kantor Direktur (manusia) berada di lantai ini dan tidak dihitung sebagai personel AI.</p>}
      </div>
    );
  }

  if (focus.level === 'room') {
    const room = ROOMS.find(item => item.id === focus.roomId);
    const inRoom = staff.filter(person => stationOf(person.code)?.roomId === focus.roomId);
    return (
      <div className="space-y-3">
        <Heading kicker={`Lantai ${focus.floor} · Ruangan`} title={room?.name ?? ''} onBack={onBack} backLabel={`Lantai ${focus.floor}`} />
        {focus.roomId === 'r5-dir' && <p className="text-sm text-slate-300">Kantor Direktur manusia. Tidak ada personel AI yang ditempatkan di ruangan ini.</p>}
        {focus.roomId.endsWith('-meet') && <p className="text-sm text-slate-300">Area rapat dan koordinasi. Personel berpindah ke sini hanya saat statusnya Melakukan rapat.</p>}
        <div className="space-y-2">{inRoom.map(person => <StaffRow key={person.code} person={person} onPick={onStaff} />)}</div>
      </div>
    );
  }

  const person = staff.find(item => item.code === focus.code);
  if (!person) return <button type="button" onClick={onBack} className="text-sm text-[#e7c978] underline">Kembali</button>;
  const related = menus.filter(menu => person.menus.includes(menu.no));
  return (
    <div className="space-y-3">
      <Heading kicker={person.code} title={person.name} onBack={onBack} backLabel={`Lantai ${person.floor}`} />
      <StatusChip status={person.status} />
      <dl className="space-y-2 text-sm">
        <div><dt className="text-[11px] uppercase tracking-wider text-slate-400">Tugas utama</dt><dd className="text-slate-200">{person.duty}</dd></div>
        <div><dt className="text-[11px] uppercase tracking-wider text-slate-400">Aktivitas saat ini</dt><dd className="text-slate-200">{person.task}</dd></div>
        <div><dt className="text-[11px] uppercase tracking-wider text-slate-400">Status sejak</dt><dd className="text-slate-200">{sinceLabel(person.statusSince)}</dd></div>
      </dl>
      {related.length > 0 && (
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Menu terkait</h3>
          <ul className="mt-1 space-y-1">
            {related.map(menu => (
              <li key={menu.slug}><Link className="text-sm text-[#e7c978] underline underline-offset-4" to={`/direktur/${menu.slug}`}>{String(menu.no).padStart(2, '0')} · {menu.title}</Link></li>
            ))}
          </ul>
        </div>
      )}
      <p className="rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/5 p-2 text-[11px] leading-relaxed text-slate-400">{snapshot.notice}</p>
    </div>
  );
}

function Heading({ kicker, title, note, onBack, backLabel }: { kicker: string; title: string; note?: string; onBack?: () => void; backLabel?: string }) {
  return (
    <div>
      {onBack && <button type="button" onClick={onBack} className="mb-1 text-[11px] text-slate-400 hover:text-white">‹ {backLabel}</button>}
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e7c978]">{kicker}</p>
      <h2 className="text-lg font-bold leading-tight text-white">{title}</h2>
      {note && <p className="mt-0.5 text-xs text-slate-400">{note}</p>}
    </div>
  );
}
