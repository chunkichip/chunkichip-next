const {test}=require('node:test');const assert=require('node:assert/strict');const express=require('express');const crypto=require('crypto');const holiday=require('../holiday');
const now=Date.parse('2026-12-09T16:59:00-05:00');
const make=()=>({packageKey:'full',flavors:{'Chocolate Chip':16},pickupAt:holiday.slots(now)[0],name:'Alex Baker',email:'alex@example.com',phone:'6035550123',attemptId:crypto.randomUUID()});
test('5pm Eastern cutoff removes tomorrow, closes holidays and excludes past dates',()=>{
 assert.equal(holiday.slots(now)[0],'2026-12-10T16:00:00.000Z');
 assert.equal(holiday.slots(Date.parse('2026-12-09T17:00:00-05:00'))[0],'2026-12-11T16:00:00.000Z');
 assert.equal(holiday.slots(Date.parse('2026-12-12T17:00:00-05:00'))[0],'2026-12-16T16:00:00.000Z');
 assert.ok(holiday.slots(now).every(at=>at<'2026-12-25T05:00:00Z'));
 assert.equal(holiday.slots(Date.parse('2026-12-23T17:00:00-05:00')).length,0);
});
test('validates full counts and even mini assortments; rejects client prices and invalid flavors',()=>{
 assert.equal(holiday.validate({...make(),price:1},now).pack.price,6500);
 for(const flavors of [{'Chocolate Chip':60},{'Chocolate Chip':30,'M&M’s':30},{'Chocolate Chip':20,'M&M’s':20,'Holiday Sprinkle Sugar':20}])assert.equal(holiday.validate({...make(),packageKey:'mini',flavors},now).pack.price,5500);
 for(const extra of [{flavors:{'Chocolate Chip':15}},{flavors:{'Unknown':16}},{packageKey:'mini',flavors:{'Chocolate Chip':40,'M&M’s':20}},{packageKey:'wrong'},{name:''},{pickupAt:'2026-12-25T16:00:00.000Z'}])assert.throws(()=>holiday.validate({...make(),...extra},now));
 assert.throws(()=>holiday.validate(make(),Date.parse('2026-12-09T17:00:00-05:00')));
});
test('checkout preserves server price, taxes, pickup details and idempotency without taking payment',async t=>{
 const sent=[];const square={locations:{get:async()=>({location:{status:'ACTIVE'}})},checkout:{paymentLinks:{create:async body=>{sent.push(body);return{paymentLink:{url:'https://square.link/example'}};}}}};
 const app=express();app.use(express.json());app.use(holiday({square,configuredLocations:()=>[{id:'milford',squareLocationId:'shop'}],searchCatalog:async()=>[{itemData:{name:'12 Cookie Box',taxIds:['tax']}}],now:()=>now}));
 const server=app.listen(0);t.after(()=>server.close());const url=`http://127.0.0.1:${server.address().port}`;
 const body={...make(),packageKey:'mini',flavors:{'Chocolate Chip':60},price:1};
 for(let i=0;i<2;i++){const r=await fetch(url+'/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200);}
 assert.equal(sent[0].order.lineItems[0].basePriceMoney.amount,5500n);assert.equal(sent[0].order.taxes[0].catalogObjectId,'tax');assert.equal(sent[0].order.fulfillments[0].pickupDetails.pickupAt,body.pickupAt);assert.match(sent[0].order.lineItems[0].note,/60 Chocolate Chip/);assert.equal(sent[0].idempotencyKey,sent[1].idempotencyKey);
});
