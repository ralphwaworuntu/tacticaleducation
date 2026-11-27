import type { ReactNode } from 'react';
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

const roomNameOf = (code: string) => ROOMS.find(room => room.id === stationOf(code)?.roomId)?.name ?? '-';

function StaffRow({ person, onPick }: { person: StaffSnapshot; onPick: (code: string) => void }) {
  return (
    <button type="button" className={`${rowClass} flex-col items-stretch gap-1`} onClick={() => onPick(person.code)}
      aria-label={`${person.code} ${person.persona}, ${person.name}, ${person.status}. Lihat detail`}>
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-[11px] text-[#e7c978]">{person.code} · {person.persona}</span>
          <span className="block truncate text-sm font-medium text-white">{person.name}</span>
        </span>
        <StatusChip status={person.status} />
      </span>
      <span className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="min-w-0 truncate">{roomNameOf(person.code)} · {person.taskCount.aktif} aktif / {person.taskCount.antre} antre</span>
        <span className="shrink-0 font-semibold text-[#e7c978]">Lihat detail ›</span>
      </span>
    </button>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-[11px] uppercase tracking-wider text-slate-400">{label}</dt><dd className="text-slate-200">{children}</dd></div>;
}

function TaskCounts({ person }: { person: StaffSnapshot }) {
  const cells: Array<[string, number]> = [['Aktif', person.taskCount.aktif], ['Antre', person.taskCount.antre], ['Selesai', person.taskCount.selesai]];
  return (
    <ul className="grid grid-cols-3 gap-2">
      {cells.map(([label, value]) => (
        <li key={label} className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-center">
          <span className="block text-lg font-bold text-[#f1d98f]">{value}</span>
          <span className="block text-[10px] uppercase tracking-wider text-slate-400">{label}</span>
        </li>
      ))}
    </ul>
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
  const latest = staff
    .flatMap(person => person.history.slice(0, 1).map(item => ({ code: person.code, ...item })))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 4);
  if (!snapshot) return <p className="text-sm text-slate-400" role="status">Memuat snapshot kantor…</p>;

  if (focus.level === 'building') {
    return (
      <div className="space-y-3">
        <Heading kicker="Gedung" title="Tactical AI Office" note={`${floors.length} lantai · ${staff.length} personel AI · Kantor Direktur di Lantai 5`} />
        <dl className="grid grid-cols-3 gap-2 text-center">
          {([['Tugas aktif', staff.reduce((sum, person) => sum + person.taskCount.aktif, 0)], ['Antre', staff.reduce((sum, person) => sum + person.taskCount.antre, 0)], ['Selesai', staff.reduce((sum, person) => sum + person.taskCount.selesai, 0)]] as Array<[string, number]>).map(([label, value]) => (
            <div key={label} className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
              <dd className="text-lg font-bold text-[#f1d98f]">{value}</dd>
              <dt className="text-[10px] uppercase tracking-wider text-slate-400">{label}</dt>
            </div>
          ))}
        </dl>
        <ul className="space-y-2">
          {floors.map(floor => {
            const people = staff.filter(person => person.floor === floor.level);
            return (
              <li key={floor.level}>
                <button type="button" className={rowClass} onClick={() => onFloor(floor.level)}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#d4af37]/15 text-sm font-bold text-[#f1d98f]">{floor.level}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{floor.name}</span>
                    <span className="block text-[11px] text-slate-400">{people.length} personel AI · {people.reduce((sum, person) => sum + person.taskCount.aktif, 0)} tugas aktif</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Personel AI ({staff.length})</h3>
        <div className="space-y-2">{staff.map(person => <StaffRow key={person.code} person={person} onPick={onStaff} />)}</div>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Aktivitas terbaru</h3>
        <ul className="space-y-1.5">
          {latest.map(item => (
            <li key={`${item.code}-${item.at}`} className="text-[11px] leading-snug text-slate-300">
              <span className="text-[#e7c978]">{item.code}</span> · {item.status} <span className="text-slate-500">· {sinceLabel(item.at)}</span>
              <span className="block text-slate-500">{item.note}</span>
            </li>
          ))}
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
      <Heading kicker={`${person.code} · ${person.name}`} title={person.persona} onBack={onBack} backLabel={`Lantai ${person.floor}`} />
      <StatusChip status={person.status} />
      <dl className="space-y-2 text-sm">
        <Fact label="Posisi">{person.name}</Fact>
        <Fact label="Lokasi ruangan">Lantai {person.floor} · {roomNameOf(person.code)}</Fact>
        <Fact label="Tugas utama">{person.duty}</Fact>
        <Fact label="Tugas aktif">{person.task}</Fact>
        <Fact label="Status sejak">{sinceLabel(person.statusSince)}</Fact>
      </dl>
      <TaskCounts person={person} />
      <div>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Riwayat aktivitas</h3>
        <ol className="mt-1 space-y-1.5 border-l border-[#d4af37]/40 pl-3">
          {[...person.history].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).map(item => (
            <li key={item.at} className="text-[11px] leading-snug text-slate-300">
              <span className="font-medium text-white">{item.status}</span> <span className="text-slate-500">· {sinceLabel(item.at)}</span>
              <span className="block text-slate-400">{item.note}</span>
            </li>
          ))}
        </ol>
      </div>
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
