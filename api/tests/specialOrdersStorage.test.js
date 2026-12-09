/* eslint-disable @typescript-eslint/no-require-imports -- Node test suite uses CommonJS. */
const test=require('node:test');
const {PGlite}=require('@electric-sql/pglite');
const fs=require('fs');const assert=require('node:assert/strict');const crypto=require('node:crypto');
test('special order migration enforces atomic history, revisions, replay and private access',async t=>{
 const db=new PGlite();t.after(()=>db.close());await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
 await db.exec(fs.readFileSync(require('node:path').join(__dirname,'../../supabase/setup/special-orders.sql'),'utf8'));
 const order={id:crypto.randomUUID(),location:'milford',kind:'custom',name:'Test',email:'test@example.com',phone:'6035550101',due_at:'2027-02-05T17:00:00Z',quantity:16,details:'Vanilla frosting',total_cents:6500,status:'inquiry',source:'employee'};
 const actor=crypto.randomUUID(),requestId=crypto.randomUUID();
 const save=async(o,v,key=requestId)=>{const result=await db.query('select public.save_special_order($1::jsonb,$2,$3::uuid,$4,$5::uuid) as saved',[JSON.stringify(o),v,actor,'Test',key]);return result.rows[0].saved;};
 const first=await save(order,0);assert.equal(first.version,1);assert.equal(first.payment_status,'unpaid');assert.deepEqual(await save(order,0),first);
 await assert.rejects(()=>save({...order,quantity:17},0));
 const second=await save({...first,internal_note:'Box separately'},1,crypto.randomUUID());assert.equal(second.version,2);
 await assert.rejects(()=>save({...first,internal_note:'Overwrite'},1,crypto.randomUUID()));
 assert.equal((await db.query('select count(*)::int as n from special_order_events')).rows[0].n,2);
 // A failed write must leave both the prior order and its audit trail intact.
 await assert.rejects(()=>save({...second,quantity:-1},2,crypto.randomUUID()));
 assert.equal((await db.query('select version from special_orders')).rows[0].version,2);
 assert.equal((await db.query('select count(*)::int as n from special_order_events')).rows[0].n,2);
 await db.exec('set role anon');await assert.rejects(()=>db.query('select * from special_orders'));await assert.rejects(()=>save(order,0));await db.exec('reset role');
 await db.exec('set role authenticated');await assert.rejects(()=>db.query('select * from special_order_events'));await assert.rejects(()=>save(order,0));await db.exec('reset role');
 await db.exec('set role service_role');assert.equal((await db.query('select count(*)::int as n from special_orders')).rows[0].n,1);
});
