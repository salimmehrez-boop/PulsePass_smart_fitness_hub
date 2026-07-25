import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';

interface GymMarketRecord {
  sourceRow: number;
  locationId: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  verificationStatus: string;
  commercialStatus: string | null;
}

interface GymMarketSnapshot {
  source: {
    workbook: string;
    sheet: string;
    workbookSha256: string;
    sourceRecordCount: number;
    selectedRecordCount: number;
    commercialDisclaimer: string;
  };
  records: GymMarketRecord[];
}

const snapshotPath = new URL('../prisma/data/gym-market-verified.json', import.meta.url);

describe('Gym market seed snapshot', () => {
  it('contains a traceable and internally consistent verified catalog', async () => {
    const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8')) as GymMarketSnapshot;

    expect(snapshot.source.workbook).toBe('Case Study V2 - Gym Market Database Updated.xlsx');
    expect(snapshot.source.sheet).toBe('Gym Database');
    expect(snapshot.source.sourceRecordCount).toBe(297);
    expect(snapshot.source.selectedRecordCount).toBe(54);
    expect(snapshot.source.workbookSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(snapshot.source.commercialDisclaimer).toContain('not confirmed PulsePass partners');
    expect(snapshot.records).toHaveLength(snapshot.source.selectedRecordCount);

    const locationIds = new Set(snapshot.records.map(record => record.locationId));
    expect(locationIds.size).toBe(snapshot.records.length);

    for (const record of snapshot.records) {
      expect(record.sourceRow).toBeGreaterThan(1);
      expect(record.locationId).toMatch(/^PP-GYM-\d{4}$/);
      expect(record.name.trim()).not.toBe('');
      expect(record.city.trim()).not.toBe('');
      expect(record.address.trim()).not.toBe('');
      expect(record.latitude).toBeGreaterThanOrEqual(-90);
      expect(record.latitude).toBeLessThanOrEqual(90);
      expect(record.longitude).toBeGreaterThanOrEqual(-180);
      expect(record.longitude).toBeLessThanOrEqual(180);
      expect(record.verificationStatus).toBe('Google Maps verified');
    }
  });

  it('assigns the gym demo account to PLAY FITNESS without claiming a partnership', async () => {
    const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8')) as GymMarketSnapshot;
    const demoGym = snapshot.records.find(record => record.locationId === 'PP-GYM-0005');

    expect(demoGym?.name).toBe('PLAY FITNESS');
    expect(demoGym?.city).toBe('Casablanca');
    expect(demoGym?.commercialStatus).toBe('Uncontacted');
  });
});
