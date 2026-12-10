'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGameRules } = require('../game-rules.cjs');
const { SquadEngine, makeMember } = loadGameRules();

function scenario(classKey, atp=0, maxAtp=8) {
  const a=Object.assign(makeMember('a','A'),{classKey,atp,maxAtp});
  const b=Object.assign(makeMember('b','B'),{classKey:'macrofaag',atp:0,maxAtp:8});
  const state={code:'TEST',status:'battle',members:{a,b},battle:{id:'b1',round:1,turnQueue:['a','b','e'],turnIndex:0,turnNumber:0,activePlayerId:'a',phase:'player',events:[],eventSeq:0,log:[],enemies:[{id:'e',hp:100,maxHp:100}],enemyHp:100,maxEnemyHp:100}};
  const engine=Object.create(SquadEngine.prototype);
  engine.state=state;
  return {a,b,state,engine};
}
function meditate(engine) {
  engine.command('a','action',{type:'meditate',battleId:'b1',turnNumber:0});
}
for(const [key,expected] of [['macrofaag',2],['enzym',3]]) {
  test(key+' meditation grants exactly one extra ATP on next own turn',()=>{
    const {a,b,state,engine}=scenario(key);
    meditate(engine);
    assert.equal(a.atp,0);
    assert.equal(a.meditationPending,true);
    assert.equal(state.battle.activePlayerId,'b');
    assert.throws(()=>meditate(engine),/beurt/);
    engine.nextTurn();
    assert.equal(a.atp,0);
    assert.equal(a.meditationPending,true);
    engine.nextTurn();
    assert.equal(a.atp,expected);
    assert.equal(a.meditationPending,false);
    assert.equal(b.atp,1);
    for(let i=0;i<3;i++)engine.nextTurn();
    assert.equal(a.atp,expected+(key==='enzym'?2:1));
  });
}
test('meditation respects ATP cap',()=>{
  const {a,engine}=scenario('macrofaag',8,8);
  meditate(engine);engine.nextTurn();engine.nextTurn();
  assert.equal(a.atp,8);assert.equal(a.meditationPending,false);
});
test('meditation does not carry into rest or another battle',()=>{
  const {a,engine}=scenario('macrofaag');
  meditate(engine);engine.finishBattle('defeat');
  assert.equal(a.meditationPending,false);
});
test('pending meditation survives serialization before next turn',()=>{
  const {state,engine}=scenario('macrofaag');
  meditate(engine);
  const loaded=JSON.parse(JSON.stringify(state));
  const resumed=Object.create(SquadEngine.prototype);
  resumed.state=loaded;
  resumed.nextTurn();resumed.nextTurn();
  assert.equal(loaded.members.a.atp,2);
  assert.equal(loaded.members.a.meditationPending,false);
});
