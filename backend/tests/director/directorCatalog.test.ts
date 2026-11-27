import { describe, expect, it } from 'vitest';
import {
  AI_PERSONNEL, AI_STATUSES, DIRECTOR_MENUS, FLOORS, MENU_GROUPS, buildSimulatedSnapshot,
} from '../../src/modules/director/director.catalog';

describe('katalog Director Command Center', () => {
  it('memuat 29 menu berurutan tanpa slug ganda', () => {
    expect(DIRECTOR_MENUS).toHaveLength(29);
    expect(DIRECTOR_MENUS.map(item => item.no)).toEqual(Array.from({ length: 29 }, (_, i) => i + 1));
    expect(new Set(DIRECTOR_MENUS.map(item => item.slug)).size).toBe(29);
  });

  it('membagi menu ke tujuh kelompok sesuai Blueprint XIII', () => {
    expect(MENU_GROUPS).toHaveLength(7);
    const count = (id: string) => DIRECTOR_MENUS.filter(item => item.group === id).length;
    expect([count('executive'), count('administration'), count('academic'), count('finance'),
      count('creative'), count('document'), count('system')]).toEqual([4, 7, 4, 1, 2, 3, 8]);
  });

  it('tidak berpura-pura aktif: hanya Virtual AI Office yang ACTIVE', () => {
    expect(DIRECTOR_MENUS.filter(item => item.availability === 'ACTIVE').map(item => item.no)).toEqual([1]);
  });

  it('memuat 13 personel pada lima lantai dengan sebaran 3/3/2/2/3', () => {
    expect(AI_PERSONNEL).toHaveLength(13);
    expect(FLOORS).toHaveLength(5);
    const perFloor = [5, 4, 3, 2, 1].map(level => AI_PERSONNEL.filter(p => p.floor === level).length);
    expect(perFloor).toEqual([3, 3, 2, 2, 3]);
  });

  it('memuat 14 status resmi dengan urutan tetap', () => {
    expect(AI_STATUSES).toHaveLength(14);
    expect(AI_STATUSES[0]).toBe('Standby');
    expect(AI_STATUSES[13]).toBe('Nonaktif');
  });
});

describe('snapshot simulasi', () => {
  it('selalu bertanda simulasi dan memuat 13 personel', () => {
    const snapshot = buildSimulatedSnapshot(1_800_000_000_000);
    expect(snapshot.simulation).toBe(true);
    expect(snapshot.source).toBe('MOCK');
    expect(snapshot.staff).toHaveLength(13);
    for (const person of snapshot.staff) {
      expect(AI_STATUSES).toContain(person.status);
      expect(person.task.startsWith('[SIMULASI]')).toBe(true);
      expect(person.persona.length).toBeGreaterThan(3);
      expect(person.history).toHaveLength(5);
      expect(person.history.every(item => item.note.startsWith('[SIMULASI]'))).toBe(true);
      expect(person.taskCount.aktif).toBeGreaterThanOrEqual(0);
    }
  });

  it('deterministik untuk waktu yang sama', () => {
    expect(buildSimulatedSnapshot(1_800_000_000_000)).toEqual(buildSimulatedSnapshot(1_800_000_000_000));
  });

  it('seluruh 14 status muncul dalam satu siklus sintetis', () => {
    const seen = new Set<string>();
    for (let step = 0; step < 40; step += 1) {
      for (const person of buildSimulatedSnapshot(1_800_000_000_000 + step * 7000).staff) seen.add(person.status);
    }
    expect(seen.size).toBe(14);
  });
});
