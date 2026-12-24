import assert from 'node:assert/strict';
import { normalize, visible, registerDayWorkspace } from './dayworkspace.mjs';
const input = {active:true, title:'Promo',start:'2026-12-23',end:'2026-12-23'};
assert.equal(visible(input, Date.parse('2026-12-22T16:59:59Z')).promo,null);
assert.equal(visible(input, Date.parse('2026-12-22T17:00Z')).promo.title,'Promo');
assert.equal(visible(input, Date.parse('2026-12-23T17:00Z')).promo,null);
assert.throws(()=>normalize({...input,end:'2026-12-22'}));
assert.throws(()=>normalize({release:true,version:'2.0.0',apk:'javascript:alert(1)'}));
assert.throws(()=>normalize({active:true,title:' '}));
assert.deepEqual(visible(normalize({notes:'draft', title:'draft'})),{promo:null,android:null});
const routes = {};
const auth = () => {};
let row = {id:1,description:'{"other":123}'};
registerDayWorkspace({
  get(path,...handlers){routes[path]=handlers},
  put(path,...handlers){routes['PUT'+path]=handlers}
},auth,async (_,path,opts) => {
  if(opts) {
    assert.equal(opts.method,'PATCH');
    row = {...row,...JSON.parse(opts.body)};
  }
  return [row];
});
const [guard,save] = routes['PUT/api/admin/dayworkspace'];
assert.equal(guard,auth);
assert.equal(routes['/api/admin/dayworkspace'][0],auth);
const ctx = {header(){},json:(obj,status=200)=>({obj,status}),req:{json:async()=>({active:true,title:'Promo'})}};
assert.equal((await save(ctx)).status,200);
assert.equal(JSON.parse(row.description).other,123);
assert.equal((await save(ctx)).status,409);
assert.equal((await routes['/api/dayworkspace/config'][0](ctx)).obj.promo.title,'Promo');
console.log('Jadwal WIB, validasi, publikasi, middleware admin dan konflik penyimpanan OK');
const batch=normalize({promos:[{active:true,title:'A',image:'https://kitakerja.biz.id/uploads/1.jpg'},{active:true,title:'B'},{title:'Off',active:false}],release:true,apk:'https://example.org/a.apk',version:'2'})
assert.equal(visible(batch,0).promo.title,'A')
assert.equal(visible(batch,60000).promo.title,'B')
assert.equal(visible(batch).promos.length,2)
assert.equal(visible(batch).android.version,'2')
assert.equal(normalize({version:'2.5'}).version,'2.5')
assert.equal(visible(normalize({promos:[]})).promo,null)
assert.throws(()=>normalize({promos:Array(21).fill(input)}))
assert.throws(()=>normalize({promos:[{title:'bad',image:'javascript:alert(1)'}]}))
