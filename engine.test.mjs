import test from 'node:test';
import assert from 'node:assert/strict';
import E from './engine.js';

const fixedRng = (val = 0.5) => () => val;

test('initial state starts with Rp 15jt, 15 diamonds, 3 empty + 3 gudang rooms, and positive surplus when filled', () => {
  const s = E.createInitialState(fixedRng(0.5));
  E.completeSetup(s, { title: 'Papi', ownerName: 'Budi', kosName: 'Kos Melati' });
  assert.equal(s.cash, 15_000_000);
  assert.equal(s.diamonds, 15);
  assert.equal(s.rooms.length, 6);
  assert.equal(s.rooms.filter((r) => r.status === 'empty').length, 3);
  assert.equal(s.rooms.filter((r) => r.status === 'gudang').length, 3);

  for (const rId of ['101', '102', '103']) {
    s.applicants.push({
      id: 't_' + rId, name: 'Anak Kos ' + rId, job: 'Mahasiswa',
      archetype: 'mahasiswa', budget: 1_500_000, needs: ['kasur'],
      trait: 'Hemat', hiddenTrait: 'Rapi', checked: false, avatarColor: '#10b981'
    });
    assert.equal(E.assignTenant(s, 't_' + rId, rId).ok, true);
  }
  const proj = E.monthlyProjection(s);
  assert.ok(proj.netMonthly > 2_500_000, `Expected healthy surplus, got ${proj.netMonthly}`);
});

test('accept-and-evict exploit yields zero net cash profit and drops reputation', () => {
  const s = E.createInitialState(fixedRng(0.5));
  E.completeSetup(s, { title: 'Mami', ownerName: 'Sari', kosName: 'Kos Melati' });
  s.applicants.push({
    id: 'v1', name: 'Andi', job: 'Mahasiswa', archetype: 'mahasiswa',
    budget: 1_400_000, needs: [], trait: 'Hemat', hiddenTrait: '', checked: false, avatarColor: '#ef4444'
  });
  const startCash = s.cash;
  const startRep = s.reputation;
  assert.equal(E.assignTenant(s, 'v1', '101').ok, true);
  assert.ok(s.cash > startCash);

  const ev = E.evictTenant(s, '101');
  assert.equal(ev.ok, true);
  assert.equal(s.cash, startCash);
  assert.ok(s.reputation < startRep);
  assert.equal(s.rooms[0].cleanDaysLeft, 1);
});

test('7-slot furniture, equipAllBase atomic check, and worker cap work properly', () => {
  const s = E.createInitialState(fixedRng(0.5));
  E.completeSetup(s, { title: 'Papi', ownerName: 'Budi', kosName: 'Kos Melati' });

  // Equip all 7 base items (5jt) + grants 105 XP -> levels up to Lv 2 (+3jt bonus)
  const before = s.cash;
  assert.equal(E.equipAllBase(s, '101').ok, true);
  assert.equal(s.level, 2);
  assert.equal(s.cash, before - 5_000_000 + 3_000_000);
  assert.equal(E.roomTier(s.rooms[0]), 'Standar');

  // Calling equipAllBase again fails cleanly
  assert.equal(E.equipAllBase(s, '101').ok, false);

  // Worker cap: maxWorkers = 2, renovating 3rd room blocked
  s.cash = 50_000_000;
  assert.equal(E.renovateRoom(s, '104').ok, true);
  assert.equal(E.renovateRoom(s, '105').ok, true);
  assert.equal(E.renovateRoom(s, '106').ok, false, '3rd worker should be blocked when maxWorkers=2');

  // Finish renovations in 2 days
  E.stepDay(s, fixedRng(0.9));
  E.stepDay(s, fixedRng(0.9));
  assert.equal(s.rooms[3].status, 'empty');
});

test('multi-floor up to 8, shared facilities, warung stock, district plots, and stock market work without exploits', () => {
  const s = E.createInitialState(fixedRng(0.5));
  E.completeSetup(s, { title: 'Papi', ownerName: 'Budi', kosName: 'Kos Melati' });
  s.cash = 500_000_000;
  s.level = 10;

  // Build Floor 2
  assert.equal(E.startBuildNextFloor(s).ok, true);
  assert.ok(s.buildingFloor);
  for (let i = 0; i < 3; i++) E.stepDay(s, fixedRng(0.9));
  assert.equal(s.builtFloors, 2);
  assert.equal(s.rooms.length, 12);

  // Shared facility
  assert.equal(E.buySharedFacility(s, 'parkir').ok, true);
  assert.equal(E.buySharedFacility(s, 'parkir').ok, false);

  // Warung stock & atomic collectMapCoins
  assert.equal(E.upgradeWarung(s).ok, true);
  assert.equal(E.buyWarungStock(s, 'mie', -5).ok, false);
  assert.equal(E.buyWarungStock(s, 'mie', 10).ok, true);
  E.stepDay(s, fixedRng(0.9));
  const coins = s.warungCoins;
  assert.ok(coins >= 0);
  if (coins > 0) {
    assert.equal(E.collectMapCoins(s, 'warung').ok, true);
    assert.equal(E.collectMapCoins(s, 'warung').ok, false, 'Double collect must yield nothing');
  }

  // District plot & business
  assert.equal(E.buyPlot(s, 'plot_samping').ok, true);
  assert.equal(E.buildPlotBusiness(s, 'plot_samping', 'warmindo').ok, true);
  assert.equal(E.upgradePlotBusiness(s, 'plot_samping').ok, true);

  // Stock market trade bounds
  const price = s.stocks.ENER.price;
  assert.equal(E.buyStock(s, 'ENER', 10).ok, true);
  assert.equal(s.stocks.ENER.shares, 10);
  assert.equal(E.sellStock(s, 'ENER', 15).ok, false, 'Cannot sell more shares than owned');
  assert.equal(E.sellStock(s, 'ENER', 4).ok, true);
  assert.equal(s.stocks.ENER.shares, 6);
  assert.ok(price > 0);
});

test('quests prevent double claim, save code export/import roundtrips cleanly, and hit-testing picks rooms/plots', () => {
  const s = E.createInitialState(fixedRng(0.5));
  E.completeSetup(s, { title: 'Papi', ownerName: 'Budi', kosName: 'Kos Melati' });
  assert.equal(E.assignTenant(s, s.applicants[0].id, '101').ok, true);

  assert.equal(E.claimQuest(s, 'q_first_tenant').ok, true);
  assert.equal(E.claimQuest(s, 'q_first_tenant').ok, false, 'Quest double-claim blocked');

  const code = E.exportSaveCode(s);
  const imp = E.importSaveCode(code, fixedRng(0.5));
  assert.equal(imp.ok, true);
  assert.equal(imp.state.kosName, 'Kos Melati');
  assert.equal(imp.state.rooms[0].status, 'occupied');

  assert.equal(E.importSaveCode('not-valid-base64!!!').ok, false);

  const cam = { cx: 600, cy: 360, panX: 0, panY: 0, zoom: 1 };
  const rect101 = E.roomGridRect(s.rooms[0]);
  const pt101 = E.isoToScreen(rect101.gx0 + 0.35, rect101.gy0 + 0.35, rect101.gz + 44, cam);
  assert.deepEqual(E.pickMapTarget(pt101.x, pt101.y, s, cam), { type: 'room', id: '101' });

  const rect104 = E.roomGridRect(s.rooms[3]);
  const pt104 = E.isoToScreen((rect104.gx0 + rect104.gx1) / 2, (rect104.gy0 + rect104.gy1) / 2, rect104.gz + 20, cam);
  assert.deepEqual(E.pickMapTarget(pt104.x, pt104.y, s, cam), { type: 'room', id: '104' });

  const war = E.warungGridRect();
  const wpt = E.isoToScreen((war.gx0 + war.gx1) / 2, (war.gy0 + war.gy1) / 2, 16, cam);
  assert.deepEqual(E.pickMapTarget(wpt.x, wpt.y, s, cam), { type: 'warung' });
});
