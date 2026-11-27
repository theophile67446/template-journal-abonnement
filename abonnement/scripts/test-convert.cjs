const mod = require('/app/.next/server/chunks/[root-of-the-server]__0-z6y9o._.js');
const id = 'l5r3pd1fm4qvz73xvpueocph';
const fn = mod.convertEditionFromStrapi;
console.log('Keys with convert:', Object.keys(mod).filter(k => k.includes('convert')));
if (fn) {
  fn(id).then(function(r) { console.log('SUCCESS:', JSON.stringify(r)); }).catch(function(e) { console.error('FAIL:', e.message); console.error(e.stack); });
} else {
  console.log('convertEditionFromStrapi not found. All keys:', Object.keys(mod));
}
