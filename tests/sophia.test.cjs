const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const asset = name => fs.readFileSync(path.join(__dirname, '../assets', name), 'utf8');

test('the local 2D fallback matches the HTTP rig', () => {
  const rig = asset('apprentice/rig/local-rig.js').split('window.LocalApprenticeRig=')[1];
  assert.deepEqual(JSON.parse(rig.trim().slice(0,-1)), JSON.parse(asset('apprentice/rig/rig.json')));
});

test('Sophia asset chunks contain a valid VRM with compatible costume anchors', () => {
  const parts = [0,1].map(i => {
    const text = asset('sophia/model-' + i + '.js').trim();
    const prefix = 'window.SophiaParts[' + i + ']="';
    assert.ok(text.startsWith(prefix) && text.endsWith('";'));
    return Buffer.from(text.slice(prefix.length,-2), 'base64');
  });
  const model = gunzipSync(Buffer.concat(parts));
  assert.equal(model.toString('ascii',0,4), 'glTF');
  assert.equal(model.readUInt32LE(8), model.length);
  const doc = JSON.parse(model.toString('utf8',20,20+model.readUInt32LE(12)));
  const custom = doc.extensions.VRMC_vrm.expressions.custom;
  for (const mood of ['happy','sad','relaxed','surprised','angry'])
    for (const layer of ['Lips','Eyes','Brow']) assert.ok(custom[mood+layer]);
  assert.ok(doc.extensions.VRMC_springBone.springs.length);
  const pieces = doc.meshes[0].primitives;
  const count = p => doc.accessors[p.attributes.POSITION].count;
  const anchors = JSON.parse(asset('sophia/anchors.js').trim().slice('window.SophiaAnchors='.length,-1));
  assert.equal(Object.keys(anchors).length,6);
  for (const [name,ids] of Object.entries(anchors)) {
    assert.equal(ids.length,count(pieces.find(p=>doc.materials[p.material].name===name)));
    for(const i of ids) assert.ok(Number.isInteger(i) && i>=0 && i<20000 && i%5000<count(pieces[7+Math.floor(i/5000)]));
  }
});
