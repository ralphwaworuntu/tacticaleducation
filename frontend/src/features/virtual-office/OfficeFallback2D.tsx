import type { DirectorMenu, OfficeSnapshot } from '../director/api';
import type { Focus } from './Building';
import { OfficePanel, StatusChip, StatusLegend } from './OfficePanels';
import type { RoomDef } from './officeConfig';

type Props = {
  snapshot?: OfficeSnapshot; menus: DirectorMenu[]; focus: Focus; reason: string | null;
  onFloor: (level: number) => void; onRoom: (room: RoomDef) => void; onStaff: (code: string) => void; onBack: () => void;
};

/** Tampilan 2D lengkap sebagai fallback: seluruh informasi dan navigasi 3D tersedia tanpa WebGL. */
export function OfficeFallback2D({ snapshot, menus, focus, reason, onFloor, onRoom, onStaff, onBack }: Props) {
  const floors = snapshot?.floors ?? [];
  const staff = snapshot?.staff ?? [];
  const activeFloor = focus.level === 'floor' || focus.level === 'room' ? focus.floor : null;
  return (
    <div className="h-full overflow-y-auto bg-[#06101f] p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#e7c978]">Virtual AI Office · Tampilan 2D (fallback)</p>
            {reason && <p className="mt-1 text-xs text-slate-400">{reason}</p>}
          </div>
          {floors.map(floor => {
            const people = staff.filter(person => person.floor === floor.level);
            return (
              <section key={floor.level} aria-label={`Lantai ${floor.level}`}
                className={`rounded-2xl border p-4 ${activeFloor === floor.level ? 'border-[#d4af37]' : 'border-white/10'} bg-white/[0.03]`}>
                <button type="button" onClick={() => onFloor(floor.level)} className="flex w-full items-center gap-3 text-left">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#d4af37]/15 font-bold text-[#f1d98f]">{floor.level}</span>
                  <span className="flex-1 font-semibold text-white">{floor.name}</span>
                  <span className="text-xs text-slate-400">{people.length} personel</span>
                </button>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {people.map(person => (
                    <button key={person.code} type="button" onClick={() => onStaff(person.code)}
                      className="rounded-xl border border-white/10 bg-[#0a1832] p-3 text-left hover:border-[#d4af37]/60">
                      <span className="block text-[11px] text-[#e7c978]">{person.code}</span>
                      <span className="mb-2 block truncate text-sm font-medium text-white">{person.name}</span>
                      <StatusChip status={person.status} />
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <OfficePanel snapshot={snapshot} menus={menus} focus={focus} onFloor={onFloor} onRoom={onRoom} onStaff={onStaff} onBack={onBack} />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">14 status</h3>
            <StatusLegend />
          </div>
        </aside>
      </div>
    </div>
  );
}
