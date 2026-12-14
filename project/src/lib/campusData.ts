import type { Building } from './types';

const lcitPhoto = (file: string) => `/assets/lcit/${file}`;

/**
 * PLACEHOLDER CAMPUS DATA
 *
 * The 3D massing is inspired by the supplied LCIT photographs, while these
 * identifiers, floor labels, QR codes and positions remain intentionally
 * unverified placeholders until the campus team confirms them.
 */
export const CAMPUS_BUILDINGS: Building[] = [
  {
    id: 'b-central-facade',
    name: 'Central Academic Facade — Placeholder A',
    shortName: 'Central Facade',
    code: 'LCIT-A1',
    position: [0, -5],
    size: [6.4, 3.2],
    color: '#f3e7d0',
    style: 'central',
    photo: lcitPhoto('{93579CF0-011A-4FD1-AF63-FB5944FE70F6}.png'),
    photoCaption: 'Supplied front elevation reference — used as visual inspiration only.',
    floors: [
      { id: 'a1-f1', number: 1, name: 'Ground level — placeholder use', qrCode: 'LCIT-A1-F1' },
      { id: 'a1-f2', number: 2, name: 'Upper level — placeholder use', qrCode: 'LCIT-A1-F2' },
      { id: 'a1-f3', number: 3, name: 'Upper level — placeholder use', qrCode: 'LCIT-A1-F3' },
      { id: 'a1-f4', number: 4, name: 'Upper level — placeholder use', qrCode: 'LCIT-A1-F4' },
    ],
  },
  {
    id: 'b-east-wing',
    name: 'East Academic Wing — Placeholder B',
    shortName: 'East Wing',
    code: 'LCIT-B1',
    position: [-7.7, -1.8],
    size: [4.2, 3.1],
    color: '#f5ead7',
    style: 'wing',
    photo: lcitPhoto('{E1BBC29B-3C14-4FD4-A93D-C0D3D87F6CB6}.png'),
    photoCaption: 'Supplied central-entry reference — used as visual inspiration only.',
    floors: [
      { id: 'b1-f1', number: 1, name: 'Ground level — placeholder use', qrCode: 'LCIT-B1-F1' },
      { id: 'b1-f2', number: 2, name: 'Upper level — placeholder use', qrCode: 'LCIT-B1-F2' },
      { id: 'b1-f3', number: 3, name: 'Upper level — placeholder use', qrCode: 'LCIT-B1-F3' },
      { id: 'b1-f4', number: 4, name: 'Upper level — placeholder use', qrCode: 'LCIT-B1-F4' },
    ],
  },
  {
    id: 'b-west-wing',
    name: 'West Academic Wing — Placeholder C',
    shortName: 'West Wing',
    code: 'LCIT-C1',
    position: [7.7, -1.8],
    size: [4.2, 3.1],
    color: '#f5ead7',
    style: 'wing',
    photo: lcitPhoto('{5841B43F-6F52-4BF5-B094-4CD3D09B6ECE}.png'),
    photoCaption: 'Supplied campus-wide reference — used as visual inspiration only.',
    floors: [
      { id: 'c1-f1', number: 1, name: 'Ground level — placeholder use', qrCode: 'LCIT-C1-F1' },
      { id: 'c1-f2', number: 2, name: 'Upper level — placeholder use', qrCode: 'LCIT-C1-F2' },
      { id: 'c1-f3', number: 3, name: 'Upper level — placeholder use', qrCode: 'LCIT-C1-F3' },
    ],
  },
  {
    id: 'b-courtyard-north',
    name: 'North Courtyard Wing — Placeholder D',
    shortName: 'North Wing',
    code: 'LCIT-D1',
    position: [-6.2, 5.4],
    size: [4.5, 2.8],
    color: '#eee1ca',
    style: 'wing',
    photo: lcitPhoto('{509CAAA4-53EB-47EB-84F3-7F39A6724A54}.png'),
    photoCaption: 'Supplied wide campus view — used as visual inspiration only.',
    floors: [
      { id: 'd1-f1', number: 1, name: 'Ground level — placeholder use', qrCode: 'LCIT-D1-F1' },
      { id: 'd1-f2', number: 2, name: 'Upper level — placeholder use', qrCode: 'LCIT-D1-F2' },
      { id: 'd1-f3', number: 3, name: 'Upper level — placeholder use', qrCode: 'LCIT-D1-F3' },
    ],
  },
  {
    id: 'b-courtyard-south',
    name: 'South Courtyard Wing — Placeholder E',
    shortName: 'South Wing',
    code: 'LCIT-E1',
    position: [6.2, 5.4],
    size: [4.5, 2.8],
    color: '#eee1ca',
    style: 'wing',
    photo: lcitPhoto('{516A63B8-40C2-4C5A-9F45-7EE6B139727A}.png'),
    photoCaption: 'Supplied campus overview — used as visual inspiration only.',
    floors: [
      { id: 'e1-f1', number: 1, name: 'Ground level — placeholder use', qrCode: 'LCIT-E1-F1' },
      { id: 'e1-f2', number: 2, name: 'Upper level — placeholder use', qrCode: 'LCIT-E1-F2' },
      { id: 'e1-f3', number: 3, name: 'Upper level — placeholder use', qrCode: 'LCIT-E1-F3' },
    ],
  },
  {
    id: 'b-garden-pavilion',
    name: 'Garden Pavilion — Placeholder F',
    shortName: 'Garden Pavilion',
    code: 'LCIT-F1',
    position: [0, 6.6],
    size: [3.2, 2.3],
    color: '#f6e8cb',
    style: 'garden',
    photo: lcitPhoto('{93579CF0-011A-4FD1-AF63-FB5944FE70F6}.png'),
    photoCaption: 'Supplied landscaped frontage reference — used as visual inspiration only.',
    floors: [
      { id: 'f1-f1', number: 1, name: 'Ground level — placeholder use', qrCode: 'LCIT-F1-F1' },
      { id: 'f1-f2', number: 2, name: 'Upper level — placeholder use', qrCode: 'LCIT-F1-F2' },
    ],
  },
];

export const ALL_FLOORS = CAMPUS_BUILDINGS.flatMap((b) =>
  b.floors.map((f) => ({ ...f, buildingId: b.id, buildingName: b.name, buildingShort: b.shortName }))
);

export function findFloorByQr(raw: string) {
  const normalized = raw.trim().toUpperCase();
  const floor = ALL_FLOORS.find((f) => f.qrCode === normalized);
  if (!floor) return undefined;
  const building = CAMPUS_BUILDINGS.find((b) => b.id === floor.buildingId);
  return building ? { floor, building } : undefined;
}
