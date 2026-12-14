const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const M = require('../pet-home-model.js');

test('legacy complete home unlocks upgrades in sequence, retaining progress', () => {
  let s = { ...M.fresh(), built: ['tree','house','garden'] };
  assert.equal(M.choose(s,'villa'),s);
  assert.equal(M.choose(M.fresh(),'loft').active,null);
  for (const id of ['loft','villa']) {
    s = M.choose(M.read(JSON.stringify(s)),id);
    const answers = Array.from({length:M.byId(id).need}, (_,qid)=>({exam:id,qid,correct:true}));
    s = M.credit(s,answers.slice(0,2),'day');
    s = M.credit(M.read(JSON.stringify(s)),answers,'day');
    assert.equal(s.latest,id);
    assert.equal(s.active,null);
  }
  assert.deepEqual(M.options(s),[]);
  assert.equal(s.credited.length,48);
  assert.throws(()=>M.read(JSON.stringify({...s,built:['villa']})));
});
test('calendar seasons and manual weather', () => {
  for (const [month,season] of [[0,'冬'],[2,'春'],[6,'夏'],[10,'秋'],[11,'冬']]) {
    const date = new Date(2026,month,1,17);
    assert.deepEqual(M.climate(date),{season,weather:'夕陽'});
    assert.equal(M.climate(date,'飄雪').weather,'飄雪');
  }
  assert.equal(M.climate(new Date(2026,11,1,21)).weather,'星夜');
});
function fixture() {
  let data = JSON.stringify({ver:4,coins:24,stage:2,xp:77});
  const storage = {
    getItem: key => key === 'app_pet' ? data : null,
    setItem(key,value) {
      assert.equal(key,'app_pet');
      if (this.fail) throw Error('quota');
      data = value;
    }
  };
  const window = {CloudletHomeModel:M,addEventListener(){}};
  const ctx = vm.createContext({ localStorage:storage, document:{addEventListener(){}}, window });
  const src=fs.readFileSync(require.resolve('../pet.js'),'utf8');
  vm.runInContext(src.replace('  buildToggle();\n  if (enabled()) start();','  load();'),ctx);
  return {storage,read:()=>JSON.parse(data),...window.CloudletPet};
}
test('furniture purchases charge once, exchange slots, store and restore for free',()=>{
  const f=fixture();
  assert.equal(f.arrangeHome('pond',0),true);
  assert.equal(f.arrangeHome('lamp',1),true);
  assert.equal(f.arrangeHome('pond',1),true);
  assert.deepEqual(f.read().homeLayout,{pond:1,lamp:0});
  assert.equal(f.arrangeHome('lamp',-1),true);
  assert.equal(f.arrangeHome('lamp',3),true);
  assert.equal(f.arrangeHome('swing',2),false);
  assert.equal(f.arrangeHome('lamp',4),false);
  assert.equal(f.read().coins,0);
  assert.equal(f.read().xp,77);
});
test('failed save restores currency and ownership in memory and on disk',()=>{
  const f=fixture();
  f.storage.fail=true;
  assert.equal(f.arrangeHome('lamp',0),false);
  assert.equal(f.homeWallet().coins,24);
  assert.equal(f.homeWallet().layout.lamp,undefined);
  assert.equal(f.read().homeLayout,undefined);
  f.storage.fail=false;
  assert.equal(f.arrangeHome('lamp',0),true);
  assert.equal(f.read().coins,16);
});
