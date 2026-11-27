import { MEETING, type FloorLevel, type QualityProfile } from './officeConfig';
import {
  AcousticPanel, B, Ball, Bookshelf, Cabinet, CameraRig3D, Chair, CoffeeTable, ConferenceTable, Cyl, Hologram, Lamp, LogoPlaque, Near, Neon, P,
  Plant, PodcastTable, Printer, ReceptionDesk, Rug, ServerRack, Sofa, SoftBox, WallScreen, Whiteboard, Armchair, Workstation,
} from './Furniture';
import { mat } from './shared';
import { labelTexture } from './labels';

type IProps = { quality: QualityProfile; props: boolean };
const WALL_Z = -4.43;

function Table({ p, w, d, tone = 'walnut' }: { p: [number, number, number]; w: number; d: number; tone?: 'walnut' | 'white' }) {
  return (
    <group position={p}>
      <B p={[0, 0.74, 0]} s={[w, 0.05, d]} m={tone === 'walnut' ? P.walnut : P.white} recv />
      <B p={[0, 0.77, d / 2]} s={[w, 0.012, 0.012]} m={P.gold} cast={false} />
      {[-1, 1].map(sx => [-1, 1].map(sz => <B key={`${sx}${sz}`} p={[sx * (w / 2 - 0.06), 0.36, sz * (d / 2 - 0.06)]} s={[0.05, 0.72, 0.05]} m={P.silver} cast={false} />))}
    </group>
  );
}

function DirectorDesk() {
  const plate = labelTexture('DIREKTUR', { width: 320, height: 80, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' });
  return (
    <group>
      <B p={[-5.9, 0.73, -2.8]} s={[2.4, 0.07, 1.05]} m={P.walnut} recv />
      <B p={[-5.9, 0.77, -2.8]} s={[1.9, 0.01, 0.7]} m={P.leather} cast={false} />
      <B p={[-5.9, 0.745, -2.265]} s={[2.4, 0.016, 0.016]} m={P.gold} cast={false} />
      <B p={[-7.0, 0.36, -2.8]} s={[0.06, 0.7, 0.98]} m={P.walnut} />
      <B p={[-4.8, 0.36, -2.8]} s={[0.06, 0.7, 0.98]} m={P.walnut} />
      <B p={[-5.9, 0.4, -3.2]} s={[2.1, 0.62, 0.05]} m={P.walnut} />
      <B p={[-5.9, 0.55, -2.26]} s={[2.0, 0.45, 0.025]} m={P.walnut} />
      <B p={[-5.9, 0.55, -2.245]} s={[1.5, 0.012, 0.012]} m={P.gold} cast={false} />
      <mesh position={[-5.55, 0.9, -2.2]} rotation={[-0.3, 0, 0]}><planeGeometry args={[0.5, 0.125]} /><meshBasicMaterial map={plate} toneMapped={false} /></mesh>
      <Chair x={-5.9} z={-3.55} rot={0} exec tone="tan" />
      <Near>
        <B p={[-5.9, 0.79, -2.95]} s={[0.5, 0.012, 0.15]} m={P.black} cast={false} />
        <B p={[-5.3, 0.79, -2.85]} s={[0.06, 0.012, 0.09]} m={P.black} cast={false} />
        <Ball p={[-6.7, 0.86, -2.55]} s={0.07} m={P.gold} />
        <Cyl p={[-6.7, 0.78, -2.55]} s={[0.1, 0.05, 0.1]} m={P.silver} low />
        <B p={[-6.45, 0.775, -2.55]} s={[0.3, 0.02, 0.2]} m={P.white} r={[0, 0.2, 0]} cast={false} />
        <Cyl p={[-4.95, 0.82, -2.6]} s={[0.07, 0.1, 0.07]} m={P.white} low />
      </Near>
    </group>
  );
}

function Floor5({ props }: IProps) {
  return (
    <group>
      {/* Kantor Direktur */}
      <DirectorDesk />
      <Monitor2 p={[-6.35, 0.76, -2.92]} sitter={[-5.9, -3.55]} />
      <Monitor2 p={[-5.45, 0.76, -2.92]} sitter={[-5.9, -3.55]} />
      <B p={[-5.9, 0.4, -4.24]} s={[2.5, 0.8, 0.4]} m={P.walnut} recv />
      <B p={[-5.9, 0.815, -4.24]} s={[2.54, 0.03, 0.42]} m={P.gold} cast={false} />
      <LogoPlaque p={[-5.9, 2.0, WALL_Z - 0.02]} size={1.6} />
      <Bookshelf p={[-7.8, 0, -0.5]} w={2.6} ry={Math.PI / 2} />
      <Rug p={[-6.4, 0, 1.7]} s={[3.6, 2.6]} tone="navy" />
      <Sofa p={[-6.4, 0, 0.75]} len={2.3} tone="tan" />
      <CoffeeTable p={[-6.4, 0, 1.95]} />
      <Armchair p={[-7.4, 0, 1.95]} ry={Math.PI / 2} tone="tan" />
      <Armchair p={[-5.4, 0, 1.95]} ry={-Math.PI / 2} tone="tan" />
      <Plant x={-7.5} z={3.4} tall />
      <Lamp p={[-4.4, 0, 0.5]} />
      <Rug p={[-5.9, 0, -2.7]} s={[3.2, 2.4]} tone="ivory" />
      {/* Executive Command Center */}
      <WallScreen p={[-0.4, 1.95, WALL_Z]} w={5.6} h={1.5} kind="command" />
      <Rug p={[-0.4, 0, -2.6]} s={[7.0, 2.3]} tone="navy" />
      {props && (
        <>
          <Plant x={-3.3} z={2.7} />
          <Plant x={3.1} z={2.7} tall />
          {/* Area briefing eksekutif: model gedung holografis dan sofa tamu */}
          <Rug p={[0.3, 0, 1.9]} s={[5.4, 2.6]} tone="navy" />
          <Cyl p={[0.3, 0.2, 1.9]} s={[0.9, 0.4, 0.9]} m={P.navyDeep} />
          <Cyl p={[0.3, 0.42, 1.9]} s={[0.96, 0.05, 0.96]} m={P.gold} />
          <Hologram x={0.3} y={0.5} z={1.9} color="#6fb4ff" />
          <Sofa p={[-1.7, 0, 1.9]} ry={Math.PI / 2} len={2.0} tone="grey" />
          <Sofa p={[2.3, 0, 1.9]} ry={-Math.PI / 2} len={2.0} tone="grey" />
          <Plant x={-2.9} z={3.5} tall />
          <Plant x={3.4} z={3.5} />
        </>
      )}
      {/* Rapat eksekutif */}
      <ConferenceTable p={[MEETING.center[0], 0, MEETING.center[1]]} size={[2.9, 1.2]} seats={MEETING.seats} oval tone="walnut" />
      <WallScreen p={[5.9, 1.95, WALL_Z]} w={3.2} h={1.4} kind="command" />
      {props && <Plant x={7.5} z={2.6} />}
    </group>
  );
}

/** Monitor tambahan yang menghadap kursi tertentu. */
function Monitor2({ p, sitter }: { p: [number, number, number]; sitter: [number, number] }) {
  const ry = Math.atan2(sitter[0] - p[0], sitter[1] - p[2]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Cyl p={[0, 0.006, 0]} s={[0.17, 0.012, 0.17]} m={P.graphite} low />
      <B p={[0, 0.1, 0]} s={[0.035, 0.2, 0.035]} m={P.graphite} cast={false} />
      <B p={[0, 0.37, 0]} s={[0.59, 0.36, 0.03]} m={P.black} />
      <mesh position={[0, 0.37, 0.0165]}><planeGeometry args={[0.56, 0.33]} /><meshStandardMaterial color="#0b1f45" emissive="#1d4ed8" emissiveIntensity={0.7} /></mesh>
    </group>
  );
}

function Floor4({ props }: IProps) {
  return (
    <group>
      {/* Penyusunan materi dan perpustakaan digital */}
      <Bookshelf p={[-7.0, 0, -4.27]} w={2.0} h={2.4} />
      <Bookshelf p={[-5.0, 0, -4.27]} w={2.0} h={2.4} />
      <Bookshelf p={[-7.8, 0, -0.9]} w={3.0} h={2.2} ry={Math.PI / 2} />
      <Table p={[-6.8, 0, 1.6]} w={1.4} d={0.7} />
      <Chair x={-7.2} z={0.95} rot={0} />
      <Chair x={-6.4} z={0.95} rot={0} />
      <Chair x={-7.2} z={2.25} rot={Math.PI} />
      <Chair x={-6.4} z={2.25} rot={Math.PI} />
      <Hologram x={-6.8} y={1.1} z={1.6} color="#5fb0ff" />
      <Rug p={[-6.8, 0, 1.6]} s={[2.6, 2.2]} tone="grey" />
      {/* Bank soal dan standardisasi */}
      <WallScreen p={[-2.75, 2.2, WALL_Z]} w={2.4} h={0.95} kind="archive" />
      <Cabinet p={[-4.05, 0, -4.2]} w={0.9} h={1.5} />
      <Cabinet p={[-1.45, 0, -4.2]} w={1.0} h={0.9} />
      <Printer p={[-1.45, 0, -4.2]} />
      {/* Evaluasi akademik */}
      <WallScreen p={[1.3, 1.95, WALL_Z]} w={3.2} h={1.5} kind="academic" />
      <Rug p={[1.3, 0, -2.6]} s={[3.6, 2.3]} tone="navy" />
      {props && <><Plant x={3.0} z={2.8} tall /><Plant x={-4.1} z={2.8} /></>}
      {/* Area diskusi akademik */}
      <ConferenceTable p={[MEETING.center[0], 0, MEETING.center[1]]} size={[2.6, 1.1]} seats={MEETING.seats} tone="walnut" />
      <Whiteboard p={[5.9, 1.85, WALL_Z]} w={3.0} h={1.2} />
      {props && <Plant x={7.5} z={2.6} />}
    </group>
  );
}

function Floor3({ props }: IProps) {
  return (
    <group>
      {/* Studio desain dan editing video */}
      <Neon p={[-5.0, 2.66, WALL_Z - 0.02]} w={5.0} text="TACTICAL AI CREATIVE STUDIO" color="#d8b4fe" />
      <WallScreen p={[-4.9, 1.7, WALL_Z]} w={2.4} h={0.95} kind="design" />
      <LogoPlaque p={[-2.95, 1.75, WALL_Z - 0.02]} size={1.0} />
      <Workstation deskX={-7.2} deskZ={-2.8} status="Standby" code="EDIT-01" monitors={2} variant="navy" showProps={props} />
      <WallScreen p={[-7.2, 1.75, WALL_Z]} w={1.4} h={0.9} kind="timeline" />
      <Rug p={[-5.8, 0, -2.6]} s={[5.4, 2.3]} tone="navy" />
      <CameraRig3D p={[-7.0, 0, 1.2]} ry={0.5} />
      <SoftBox p={[-7.5, 0, 2.3]} ry={0.7} color="#ffe9b0" />
      <SoftBox p={[-5.8, 0, 2.3]} ry={-0.3} color="#cfe1ff" />
      {/* Marketing dan monitoring media sosial */}
      <WallScreen p={[0.6, 1.9, WALL_Z]} w={3.4} h={1.55} kind="social" />
      <Rug p={[0.6, 0, -2.6]} s={[4.0, 2.3]} tone="navy" />
      <Ball p={[-1.4, 0.3, 1.6]} s={[0.5, 0.3, 0.5]} m={mat('#7c3aed', { roughness: 0.95 })} />
      <Ball p={[-0.6, 0.3, 2.35]} s={[0.5, 0.3, 0.5]} m={mat('#d4af37', { roughness: 0.95 })} />
      <B p={[-0.3, 0.38, 1.5]} s={[0.8, 0.04, 0.8]} m={P.white} />
      <B p={[-0.3, 0.19, 1.5]} s={[0.1, 0.38, 0.1]} m={P.alu} cast={false} />
      {props && <><Plant x={3.0} z={2.8} tall /><Plant x={-2.0} z={3.2} /></>}
      {/* Studio podcast dan konten */}
      <AcousticPanel p={[5.9, 1.6, WALL_Z]} w={3.4} h={2.2} />
      <Neon p={[5.9, 2.82, WALL_Z - 0.01]} w={1.1} text="ON AIR" color="#ff4d5a" />
      <PodcastTable p={[MEETING.center[0], 0, MEETING.center[1]]} />
      {MEETING.seats.map(([sx, sz]) => <Chair key={sx} x={sx} z={sz} rot={0} exec tone="grey" />)}
      <Rug p={[5.9, 0, -0.5]} s={[3.6, 3.0]} tone="grey" />
      <SoftBox p={[4.8, 0, 1.8]} ry={0.45} />
      <SoftBox p={[7.4, 0, 1.8]} ry={-0.45} />
      <CameraRig3D p={[6.1, 0, 2.5]} ry={Math.PI} />
    </group>
  );
}

function Floor2({ props }: IProps) {
  return (
    <group>
      {/* Keuangan */}
      <WallScreen p={[-5.1, 1.95, WALL_Z]} w={4.4} h={1.6} kind="finance" />
      <Rug p={[-5.1, 0, -2.6]} s={[3.2, 2.3]} tone="ivory" />
      <Near>
        <B p={[-7.45, 0.55, -3.95]} s={[0.8, 1.1, 0.7]} m={P.graphite} />
        <Cyl p={[-7.45, 0.7, -3.58]} s={[0.22, 0.03, 0.22]} m={P.gold} r={[Math.PI / 2, 0, 0]} />
      </Near>
      <Cabinet p={[-3.0, 0, -4.2]} w={1.0} h={1.3} />
      <Table p={[-6.4, 0, 1.4]} w={1.6} d={0.8} tone="white" />
      <Hologram x={-6.4} y={1.1} z={1.4} color="#34d399" />
      <Chair x={-6.9} z={0.6} rot={0} />
      <Chair x={-5.9} z={0.6} rot={0} />
      {props && <Plant x={-7.5} z={3.3} tall />}
      {/* Teknologi dan monitoring */}
      <ServerRack p={[-1.5, 0, -4.05]} />
      <ServerRack p={[2.2, 0, -4.05]} />
      <ServerRack p={[2.95, 0, -4.05]} />
      <WallScreen p={[0.55, 2.2, WALL_Z]} w={3.0} h={1.1} kind="uptime" />
      <Rug p={[0.6, 0, -2.6]} s={[3.6, 2.3]} tone="grey" />
      <Table p={[-0.9, 0, 1.5]} w={1.5} d={0.8} tone="white" />
      <Hologram x={-0.9} y={1.1} z={1.5} color="#22d3ee" />
      <Chair x={-1.4} z={0.7} rot={0} />
      <Chair x={-0.4} z={0.7} rot={0} />
      {/* Monitoring dan rapat */}
      <ConferenceTable p={[MEETING.center[0], 0, MEETING.center[1]]} size={[2.6, 1.1]} seats={MEETING.seats} tone="walnut" />
      <WallScreen p={[5.9, 1.95, WALL_Z]} w={3.2} h={1.4} kind="uptime" />
      {props && <Plant x={7.5} z={2.6} />}
    </group>
  );
}

function Floor1({ props }: IProps) {
  return (
    <group>
      {/* Sekretariat */}
      <Bookshelf p={[-7.0, 0, -4.27]} w={2.0} h={2.3} kind="files" />
      <Bookshelf p={[-5.3, 0, -4.27]} w={1.4} h={2.3} kind="files" />
      <Rug p={[-6.3, 0, -2.6]} s={[2.4, 2.3]} tone="navy" />
      {/* Administrasi dan arsip */}
      <WallScreen p={[-2.75, 2.15, WALL_Z]} w={2.4} h={1.0} kind="archive" />
      <Cabinet p={[-4.1, 0, -4.2]} w={0.9} h={1.6} />
      <Cabinet p={[-1.4, 0, -4.2]} w={0.9} h={1.6} />
      <Rug p={[-2.75, 0, -2.6]} s={[2.8, 2.3]} tone="grey" />
      {/* Penyusunan laporan */}
      <WallScreen p={[1.3, 1.95, WALL_Z]} w={3.2} h={1.4} kind="reports" />
      <Printer p={[3.2, 0, -4.05]} />
      <Cabinet p={[3.2, 0, -4.2]} w={0.8} h={0.9} />
      <Rug p={[1.3, 0, -2.6]} s={[3.2, 2.3]} tone="navy" />
      {/* Resepsionis utama dan area penerimaan tamu */}
      <LogoPlaque p={[5.9, 2.0, WALL_Z - 0.02]} size={2.0} />
      <ReceptionDesk p={[5.9, 0, -3.35]} w={3.2} />
      <Table p={[MEETING.center[0], 0, MEETING.center[1]]} w={2.0} d={0.9} tone="white" />
      {MEETING.seats.map(([sx, sz]) => <Chair key={sx} x={sx} z={sz} rot={0} exec tone="grey" />)}
      <Rug p={[5.9, 0, 1.9]} s={[4.2, 2.2]} tone="ivory" />
      <Sofa p={[5.0, 0, 2.55]} ry={Math.PI} len={2.0} tone="white" />
      <Sofa p={[7.1, 0, 2.55]} ry={Math.PI} len={1.6} tone="white" />
      <CoffeeTable p={[6.0, 0, 1.55]} w={1.2} d={0.55} />
      {props && <><Plant x={7.6} z={3.4} tall /><Plant x={4.5} z={-1.9} /></>}
      {props && <Lamp p={[3.9, 0, -3.6]} />}
    </group>
  );
}

/** Koridor depan: karpet runner navy berbingkai emas, bangku tunggu dan tanaman agar lantai tidak terasa kosong. */
function Corridor({ props }: { props: boolean }) {
  return (
    <group>
      <Rug p={[0, 0, 3.35]} s={[13.6, 1.3]} tone="navy" />
      <B p={[0, 0.014, 3.35 - 0.68]} s={[13.6, 0.01, 0.04]} m={P.gold} cast={false} />
      <B p={[0, 0.014, 3.35 + 0.68]} s={[13.6, 0.01, 0.04]} m={P.gold} cast={false} />
      {props && (
        <>
          <Sofa p={[-3.2, 0, 3.9]} ry={Math.PI} len={1.6} tone="grey" />
          <Sofa p={[3.6, 0, 3.9]} ry={Math.PI} len={1.6} tone="grey" />
          <Plant x={0.2} z={4.1} tall />
          <Plant x={-6.9} z={4.0} />
        </>
      )}
    </group>
  );
}

export function Interior({ level, quality }: { level: FloorLevel; quality: QualityProfile }) {
  const props = quality.props;
  const floor = (() => {
    switch (level) {
      case 5: return <Floor5 quality={quality} props={props} />;
      case 4: return <Floor4 quality={quality} props={props} />;
      case 3: return <Floor3 quality={quality} props={props} />;
      case 2: return <Floor2 quality={quality} props={props} />;
      case 1: return <Floor1 quality={quality} props={props} />;
    }
  })();
  return <>{floor}{level !== 5 && <Corridor props={props} />}</>;
}
