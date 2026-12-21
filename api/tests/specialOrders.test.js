/* eslint-disable @typescript-eslint/no-require-imports -- Node test suite uses CommonJS. */
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('crypto');
const express=require('express');
const specialOrders=require('../specialOrders');
const uuid=()=>crypto.randomUUID();
const input=()=>({id:uuid(),location:'milford',kind:'custom',name:'Test Customer',email:'test@example.com',phone:'6035550101',due_at:'2027-02-05T17:00:00Z',quantity:16,details:'Vanilla frosting, dollar sign and silver coins',total_cents:6500});
async function harness(t,options={}){
 const orders=new Map(),events=[],requests=new Map(),calls=[];
 const store=async(path,method='GET',body)=>{
  if(path==='rpc/save_special_order'){
   assert.equal(method,'POST');
   const {p_order:o,p_version:v,p_actor:actor,p_action:action,p_request_id:key}=body;
   if(requests.has(key)){assert.deepEqual(requests.get(key).body,body);return requests.get(key).result;}
   if((orders.get(o.id)?.version||0)!==v)throw Object.assign(new Error('This order changed.'),{status:409});
   const result={payment_status:'unpaid',...o,version:v+1};orders.set(o.id,result);events.push({id:events.length+1,order_id:o.id,actor,action,request_id:key});requests.set(key,{body:structuredClone(body),result});return result;
  }
  const [table,query]=path.split('?');const params=new URLSearchParams(query);let rows=table==='special_orders'?[...orders.values()]:events;
  for(const [key,value] of params)if(value.startsWith('eq.'))rows=rows.filter(r=>String(r[key])===value.slice(3));return structuredClone(rows);
 };
 let paid=false,refund=false,completed=false,paymentCalls=0,failLink=false,orderAmount=6500n,paymentState='COMPLETED';
 const square={checkout:{paymentLinks:{create:async payload=>{calls.push(payload);if(failLink){failLink=false;throw Error('lost response');}return {paymentLink:{url:'https://square.link/test',orderId:'square1'}};}}},orders:{get:async()=>({order:{id:'square1',referenceId:[...orders.keys()][0],locationId:'shop',totalMoney:{amount:orderAmount,currency:'USD'},netAmountDueMoney:{amount:paid?0n:6500n},state:'OPEN',tenders:paid?[{paymentId:'payment1'}]:[],fulfillments:[{type:'PICKUP',state:completed?'COMPLETED':'RESERVED'}],...(refund?{returnAmounts:{totalMoney:{amount:500n}}}:{})}})},payments:{get:async()=>{paymentCalls++;return {payment:{id:'payment1',orderId:'square1',locationId:'shop',status:paymentState,amountMoney:{amount:6500n,currency:'USD'},refundedMoney:{amount:refund?500n:0n}}};}}};
 const app=express();app.use(express.json({verify:(req,_res,buf)=>{req.rawBody=buf.toString();}}));app.use('/api/special-orders',specialOrders({env:{SPECIAL_ORDERS_ENABLED:'true',...options.env},configuredLocations:()=>[{id:'milford',squareLocationId:'shop'}],store,square,verifyUser:async token=>({id:token==='owner'?'00000000-0000-4000-8000-000000000001':'00000000-0000-4000-8000-000000000002',app_metadata:token==='owner'?{site_admin:true}:token==='employee'?{special_orders_role:'employee',special_orders_locations:['milford']}:token==='manager'?{special_orders_role:'manager',special_orders_locations:['milford']}: {}})}));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>server.close());
 const request=async(path='',method='GET',body,token='owner')=>{const r=await fetch(`http://127.0.0.1:${server.address().port}/api/special-orders${path}`,{method,headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};};
 const create=async(b=input(),token='owner')=>request('','POST',{...b,request_id:b.id},token);
 const action=async(id,kind,body={},token='owner')=>request(`/${id}/${kind}`,'POST',{version:orders.get(id).version,request_id:uuid(),...body},token);
 return {orders,events,calls,request,create,action,url:`http://127.0.0.1:${server.address().port}/api/special-orders`,pay:()=>{paid=true;},refund:()=>{refund=true;},fulfill:()=>{completed=true;},loseLink:()=>{failLink=true;},changeAmount:()=>{orderAmount=7000n;},pendingPayment:()=>{paymentState='APPROVED';},paymentCalls:()=>paymentCalls};
}
test('feature is disabled by default and private routes reject anonymous/customer users',async t=>{
 const h=await harness(t);assert.equal((await h.request('', 'GET',null,'')).status,401);assert.equal((await h.request('', 'GET',null,'customer')).status,403);assert.equal(h.events.length,0);
 const off=await harness(t,{env:{SPECIAL_ORDERS_ENABLED:'false'}});assert.equal((await off.request()).status,404);
});
test('employees have shop-scoped access, cannot quote, elevate roles or forge payment',async t=>{
 const h=await harness(t);assert.equal((await h.create(input(),'employee')).status,403);
 const b={...input(),total_cents:null,status:'fulfilled',payment_status:'paid'};const result=await h.create(b,'employee');assert.equal(result.status,201);assert.equal(result.data.status,'inquiry');assert.equal(result.data.payment_status,'unpaid');
 assert.equal((await h.request('?location=nashua','GET',null,'employee')).status,403);
 assert.equal((await h.action(b.id,'status',{status:'quoted'},'employee')).status,403);
 assert.equal((await h.request(`/${b.id}`,'PATCH',{version:1,total_cents:1,request_id:uuid()},'employee')).status,403);
 assert.equal((await h.request(`/${b.id}`,'PATCH',{version:1,status:'fulfilled',payment_status:'paid',request_id:uuid()},'employee')).data.status,'inquiry');
});
test('invalid quantities, contact, totals and dates cannot create an order',async t=>{
 const h=await harness(t);for(const change of [{quantity:1.5},{quantity:0},{email:'wrong'},{phone:'123'},{total_cents:1.2},{due_at:'not-a-date'},{due_at:'2027-02-30T12:00:00Z'},{location:'other'},{details:''}])assert.equal((await h.create({...input(),...change})).status,400);assert.equal(h.orders.size,0);
});
test('create retries are idempotent and stale edits cannot overwrite another employee',async t=>{
 const h=await harness(t),b=input();await h.create(b);await h.create(b);assert.equal(h.orders.size,1);assert.equal(h.events.length,1);
 const update={version:1,internal_note:'Box separately',request_id:uuid()};assert.equal((await h.request(`/${b.id}`,'PATCH',update)).status,200);
 assert.equal((await h.request(`/${b.id}`,'PATCH',{...update,internal_note:'Overwrite',request_id:uuid()})).status,409);assert.equal(h.orders.get(b.id).internal_note,'Box separately');assert.equal(h.events.length,2);
});
test('Square flow checks completed payments, preserves location/amount and syncs POS fulfillment',async t=>{
 const h=await harness(t),b=input();await h.create(b);
 assert.equal((await h.action(b.id,'status',{status:'confirmed'})).status,409);
 assert.equal((await h.action(b.id,'status',{status:'quoted'})).status,200);
 assert.equal((await h.action(b.id,'payment-link')).status,200);
 assert.equal(h.calls[0].order.locationId,'shop');assert.equal(h.calls[0].order.lineItems[0].basePriceMoney.amount,6500n);assert.equal(h.calls[0].order.fulfillments[0].pickupDetails.pickupAt,new Date(b.due_at).toISOString());
 assert.equal((await h.action(b.id,'sync')).data.status,'quoted');h.pay();assert.equal((await h.action(b.id,'sync')).data.status,'confirmed');assert.equal(h.paymentCalls(),1);
 assert.equal((await h.action(b.id,'status',{status:'production'},'employee')).status,200);assert.equal((await h.action(b.id,'status',{status:'ready'},'employee')).status,200);
 assert.equal((await h.action(b.id,'status',{status:'fulfilled'},'employee')).status,409);h.fulfill();assert.equal((await h.action(b.id,'sync')).data.status,'fulfilled');
});
test('a lost Square response locks quote edits and retry reuses the same idempotency key',async t=>{
 const h=await harness(t),b=input();await h.create(b);await h.action(b.id,'status',{status:'quoted'});h.loseLink();assert.equal((await h.action(b.id,'payment-link')).status,503);
 assert.equal(h.orders.get(b.id).payment_status,'creating');assert.equal((await h.request(`/${b.id}`,'PATCH',{version:h.orders.get(b.id).version,total_cents:7000,request_id:uuid()})).status,409);
 assert.equal((await h.action(b.id,'payment-link')).status,200);assert.equal(h.calls[0].idempotencyKey,h.calls[1].idempotencyKey);assert.match(h.events.at(-1).action,/created/);
});
test('linked quotes cannot change and refunds block further production',async t=>{
 const h=await harness(t),b=input();await h.create(b);await h.action(b.id,'status',{status:'quoted'});await h.action(b.id,'payment-link');
 assert.equal((await h.request(`/${b.id}`,'PATCH',{version:h.orders.get(b.id).version,details:'Changed design',request_id:uuid()})).status,409);
 h.pay();await h.action(b.id,'sync');h.refund();assert.equal((await h.action(b.id,'sync')).data.payment_status,'review');assert.equal((await h.action(b.id,'status',{status:'production'})).status,409);
});
test('website intake is opt-in, validates, strips internal/payment fields, and rate-limits',async t=>{
 const off=await harness(t);assert.equal((await off.request('/requests','POST',input(),'')).status,404);
 const h=await harness(t,{env:{SPECIAL_ORDERS_PUBLIC_INTAKE:'true'}}),b={...input(),internal_note:'injected',assigned_to:'owner',payment_status:'paid'};
 assert.equal((await h.request('/requests','POST',b,'')).status,202);const row=h.orders.get(b.id);assert.equal(row.source,'website');assert.equal(row.total_cents,null);assert.equal(row.internal_note,'');assert.equal(row.assigned_to,'');assert.equal(row.payment_status,'unpaid');
 assert.equal((await h.request('/requests','POST',b,'')).status,202);assert.equal(h.orders.size,1);
 for(let i=0;i<3;i++)await h.request('/requests','POST',{...b,id:uuid()},'');assert.equal((await h.request('/requests','POST',{...b,id:uuid()},'')).status,429);
});
test('signed Square updates confirm orders automatically and duplicate events do not duplicate history',async t=>{
 const webhookUrl='https://operations.example/api/special-orders/square-webhook',key='test-signature-key';
 const h=await harness(t,{env:{SPECIAL_ORDERS_SQUARE_WEBHOOK_KEY:key,SPECIAL_ORDERS_SQUARE_WEBHOOK_URL:webhookUrl}}),b=input();
 await h.create(b);await h.action(b.id,'status',{status:'quoted'});await h.action(b.id,'payment-link');h.pay();
 const payload=JSON.stringify({event_id:'event-1',type:'payment.updated',data:{object:{payment:{order_id:'square1'}}}});
 const send=signature=>fetch(h.url+'/square-webhook',{method:'POST',headers:{'Content-Type':'application/json','x-square-hmacsha256-signature':signature},body:payload});
 assert.equal((await send('forged')).status,401);assert.equal(h.orders.get(b.id).status,'quoted');
 const signature=crypto.createHmac('sha256',key).update(webhookUrl+payload).digest('base64');
 assert.equal((await send(signature)).status,200);assert.equal(h.orders.get(b.id).status,'confirmed');const count=h.events.length;
 assert.equal((await send(signature)).status,200);assert.equal(h.events.length,count);
});
test('an authorized but uncaptured payment and a changed Square amount cannot confirm an order',async t=>{
 const h=await harness(t),b=input();await h.create(b);await h.action(b.id,'status',{status:'quoted'});await h.action(b.id,'payment-link');h.pay();h.pendingPayment();assert.equal((await h.action(b.id,'sync')).data.status,'quoted');assert.equal(h.orders.get(b.id).payment_status,'pending');h.changeAmount();assert.equal((await h.action(b.id,'sync')).status,409);assert.equal(h.orders.get(b.id).status,'quoted');
});
test('database timestamp formatting does not prevent private note edits on a linked quote',async t=>{
 const h=await harness(t),b=input();await h.create(b);await h.action(b.id,'status',{status:'quoted'});await h.action(b.id,'payment-link');const old=h.orders.get(b.id);old.due_at='2027-02-05T17:00:00+00:00';
 const result=await h.request(`/${b.id}`,'PATCH',{version:old.version,internal_note:'Tray packed',request_id:uuid()},'employee');assert.equal(result.status,200);assert.equal(result.data.internal_note,'Tray packed');
});
