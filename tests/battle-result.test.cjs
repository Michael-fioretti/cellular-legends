'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadGameRules } = require('../game-rules.cjs');

const { SquadEngine } = loadGameRules();
test('defeat records final combat vitals before rest recovery', () => {
  const members = { a: { id: 'a', hp: 0, maxHp: 100, atp: 0, maxAtp: 8 }, b: { id: 'b', hp: 0, maxHp: 101, atp: 1, maxAtp: 10 } };
  const state = { status: 'battle', members, battle: { id: 'battle-1', log: [], deadline: 100, activePlayerId: 'a' } };
  const engine = Object.create(SquadEngine.prototype);
  engine.state = state;
  engine.finishBattle('defeat');
  assert.equal(state.battle.finalVitals.a.hp, 0);
  assert.equal(state.battle.finalVitals.b.atp, 1);
  assert.equal(state.members.a.hp, 25);
  assert.equal(state.members.b.hp, 26);
  assert.equal(state.members.a.atp, 2);
  assert.equal(state.members.b.atp, 4);
  assert.equal(state.status, 'lobby');
  assert.equal(state.restId, 'battle-1');
});
test('battle result presentation preserves recovered rest state', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const start = html.indexOf('function battleResultView(s){');
  const end = html.indexOf('function renderPersonalCombatHUD(s){', start);
  assert.ok(start >= 0 && end > start);
  const view = vm.runInNewContext(html.slice(start, end) + ';battleResultView;');
  const state = { members: { a: { hp: 25, maxHp: 100, atp: 2, maxAtp: 8 } }, battle: { result: 'defeat', finalVitals: { a: { hp: 0, atp: 0, maxHp: 100, maxAtp: 8 } } } };
  assert.equal(view(state).members.a.hp, 0);
  assert.equal(view(state).members.a.atp, 0);
  assert.equal(state.members.a.hp, 25);
  assert.equal(state.members.a.atp, 2);
});
