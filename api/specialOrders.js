/* eslint-disable @typescript-eslint/no-require-imports -- Operations API uses CommonJS. */
const express = require('express');
const crypto = require('crypto');
const {WebhooksHelper}=require('square');
const eventUUID=value=>crypto.createHash('sha256').update(value).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-4$3-8$4-$5');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATES = ['inquiry','quoted','confirmed','production','ready','fulfilled','cancelled'];
const NEXT = {inquiry:['quoted','cancelled'],quoted:['inquiry','confirmed','cancelled'],confirmed:['production','cancelled'],production:['ready'],ready:['fulfilled'],fulfilled:[],cancelled:[]};
const fail = (message, status=400) => Object.assign(new Error(message), {status});
function clean(input) {
 if(!input||typeof input!=='object'||Array.isArray(input))throw fail('Enter valid order details.');
 const str=(key,max,required=false)=>{const s=typeof input[key]==='string'?input[key].trim():'';if(s.length>max || (required&&!s))throw fail(`Check ${key.replaceAll('_',' ')}.`);return s;};
 const out={location:str('location',20,true),kind:str('kind',30,true),name:str('name',120,true),email:str('email',254,true),phone:str('phone',30,true),due_at:str('due_at',40,true),details:str('details',4000,true),internal_note:str('internal_note',2000),assigned_to:str('assigned_to',120)};
 if(!['milford','nashua'].includes(out.location)||!['custom','catering','holiday'].includes(out.kind)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)||out.phone.replace(/\D/g,'').length<10||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{3})?)?(Z|[+-]\d\d:\d\d)$/.test(out.due_at)||!Number.isFinite(Date.parse(out.due_at)))throw fail('Check location, contact details and pickup date with timezone.');
 const datePart=out.due_at.slice(0,10);if(new Date(`${datePart}T12:00:00Z`).toISOString().slice(0,10)!==datePart)throw fail('Choose a valid calendar date.');
 out.due_at=new Date(out.due_at).toISOString();
 if(!Number.isSafeInteger(input.quantity)||input.quantity<1||input.quantity>100000)throw fail('Enter a positive whole-item quantity.');
 out.quantity=input.quantity;
 if(input.total_cents!=null && (!Number.isSafeInteger(input.total_cents)||input.total_cents<1||input.total_cents>10000000))throw fail('Enter a valid quote in cents.');
 out.total_cents=input.total_cents??null;
 return out;
}
function database(env) {
 const key=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
 return async(path,method='GET',body)=>{
  if(!env.NEXT_PUBLIC_SUPABASE_URL||!key)throw fail('Special Orders storage is not configured.',503);
  const r=await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`,{method,headers:{apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:`Bearer ${key}`}), 'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw fail(r.status===409?'This order changed. Reload before saving.':'Special Orders storage is unavailable.',r.status===409?409:503);
  return r.json();
 };
}
module.exports=function specialOrders({env=process.env,square,configuredLocations,store=database(env),verifyUser}={}) {
 const router=express.Router();
 const run=fn=>async(req,res,next)=>{try{await fn(req,res,next);}catch(e){res.status(e.status||503).json({error:e.status?e.message:'Special Orders is temporarily unavailable. Please retry.'});}};
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');if(env.SPECIAL_ORDERS_ENABLED!=='true')return res.status(404).json({error:'Special Orders is not enabled.'});next();});
 const read=async id=>(await store(`special_orders?id=eq.${id}&limit=1`))[0];
 async function save(order,version,actor,action,requestId) {
  if(!UUID.test(requestId||''))throw fail('A request ID is required.');
  return store('rpc/save_special_order','POST',{p_order:order,p_version:version,p_actor:actor,p_action:action,p_request_id:requestId});
 }
 // Explicitly opt-in intake for a future website form; no customer routes are changed.
 const limits=new Map();
 router.post('/requests',run(async(req,res)=>{
  if(env.SPECIAL_ORDERS_PUBLIC_INTAKE!=='true')throw fail('Online requests are not enabled.',404);
  const now=Date.now(),ip=req.ip;
  for(const [key,val] of limits)if(now-val.start>3600000)limits.delete(key);
  const rate=limits.get(ip)||{start:now,count:0};if(rate.count>=5||limits.size>10000)throw fail('Please try again later or call the shop.',429);rate.count++;limits.set(ip,rate);
  const order=clean({...req.body,internal_note:'',assigned_to:'',total_cents:null});
  if(Date.parse(order.due_at)<=now)throw fail('Choose a future pickup date.');
  if(!UUID.test(req.body?.id||''))throw fail('Refresh the request form.');
  await save({...order,id:req.body.id,status:'inquiry',source:'website'},0,null,'Website inquiry',req.body.id);
  res.status(202).json({received:true,reference:req.body.id});
 }));
 router.post('/square-webhook',run(async(req,res)=>{
  if(!env.SPECIAL_ORDERS_SQUARE_WEBHOOK_KEY||!env.SPECIAL_ORDERS_SQUARE_WEBHOOK_URL)throw fail('Square updates are not configured.',503);
  const valid=await WebhooksHelper.verifySignature({requestBody:req.rawBody||'',signatureHeader:req.get('x-square-hmacsha256-signature')||'',signatureKey:env.SPECIAL_ORDERS_SQUARE_WEBHOOK_KEY,notificationUrl:env.SPECIAL_ORDERS_SQUARE_WEBHOOK_URL});
  if(!valid)throw fail('Invalid Square signature.',401);
  const event=req.body;if(typeof event.event_id!=='string'||event.event_id.length>200)throw fail('Invalid event.');
  if(!['payment.created','payment.updated','order.updated','order.fulfillment.updated','refund.created','refund.updated'].includes(event.type))return res.json({received:true});
  const requestId=eventUUID('square-event-'+event.event_id);
  if((await store(`special_order_events?request_id=eq.${requestId}&limit=1`)).length)return res.json({received:true});
  const object=event.data?.object||{};
  let orderId=object.payment?.order_id||object.order_updated?.order_id||object.order_fulfillment_updated?.order_id||object.refund?.order_id;
  if(!orderId&&object.refund?.payment_id){const data=await square.payments.get({paymentId:object.refund.payment_id});orderId=data.payment?.orderId;}
  if(!orderId)return res.json({received:true});
  const old=(await store(`special_orders?square_order_id=eq.${encodeURIComponent(orderId)}&limit=1`))[0];
  if(old)await reconcile(old,null,requestId);
  // Square retries on a storage/verification error; never acknowledge a failed save.
  res.json({received:true});
 }));
 router.use(run(async(req,res,next)=>{
  const token=req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];if(!token)throw fail('Sign in to Operations.',401);
  let user;
  if(verifyUser)user=await verifyUser(token);
  else{const r=await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`,{headers:{apikey:env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(10000)});if(!r.ok)throw fail('Please sign in again.',401);user=await r.json();}
  const m=user?.app_metadata||{};const owner=m.site_admin===true;
  if(!owner&&!['manager','employee'].includes(m.special_orders_role))throw fail('Special Orders access required.',403);
  if(!user?.id)throw fail('Please sign in again.',401);
  req.actor=user.id;req.manager=owner||m.special_orders_role==='manager';req.locations=owner?['milford','nashua']:(Array.isArray(m.special_orders_locations)?m.special_orders_locations:[]).filter(l=>['milford','nashua'].includes(l));
  req.authorized=true;
  // Continue only after the authenticated identity has been checked.
  next();
 }));
 function access(req,order){if(!order)throw fail('Order not found.',404);if(!req.locations.includes(order.location))throw fail('This shop is outside your access.',403);}
 router.get('/access',run(async(req,res)=>res.json({manager:req.manager,locations:req.locations})));
 router.get('/',run(async(req,res)=>{
  const location=String(req.query.location||'milford');if(!req.locations.includes(location))throw fail('Choose an authorized shop.',403);
  const rows=[];
  for(let offset=0;offset<=1000;offset+=500){const page=await store(`special_orders?location=eq.${location}&order=due_at.asc,id&limit=500&offset=${offset}`);rows.push(...page);if(page.length<500)break;}
  if(rows.length>1000)throw fail('Too many orders. Archive support is required before loading more than 1,000 orders.',503);
  res.json({orders:rows,manager:req.manager,locations:req.locations});
 }));
 router.get('/:id/history',run(async(req,res)=>{
  if(!UUID.test(req.params.id))throw fail('Invalid order.');access(req,await read(req.params.id));
  res.json(await store(`special_order_events?order_id=eq.${req.params.id}&order=created_at.asc,id&limit=1000`));
 }));
 router.post('/',run(async(req,res)=>{
  const order=clean(req.body);access(req,order);
  if(!UUID.test(req.body.id||''))throw fail('Refresh the order form.');
  if(order.total_cents!==null&&!req.manager)throw fail('A manager must set the quote.',403);
  const saved=await save({...order,id:req.body.id,status:'inquiry',source:'employee'},0,req.actor,'Order created',req.body.request_id);
  res.status(201).json(saved);
 }));
 const getOrder=async req=>{if(!UUID.test(req.params.id))throw fail('Invalid order.');const o=await read(req.params.id);access(req,o);if(req.body.version!==o.version)throw fail('This order changed. Reload before saving.',409);return o;};
 router.patch('/:id',run(async(req,res)=>{
  const old=await getOrder(req);
  if(['fulfilled','cancelled'].includes(old.status))throw fail('Closed orders cannot be edited.',409);
  if(old.payment_status==='creating')throw fail('Finish creating the Square link before editing.',409);
  const fields=clean({...old,...req.body});access(req,fields);
  if(old.square_order_id && ['location','kind','name','email','phone','due_at','details','quantity','total_cents'].some(k=>(k==='due_at'?Date.parse(fields[k])!==Date.parse(old[k]):fields[k]!==old[k])))throw fail('The Square payment link has locked customer, pickup and quote details.',409);
  if(!req.manager&&['total_cents','location'].some(k=>fields[k]!==old[k]))throw fail('A manager must change the quote or shop.',403);
  res.json(await save({...old,...fields},old.version,req.actor,'Order updated',req.body.request_id));
 }));
 router.post('/:id/status',run(async(req,res)=>{
  const old=await getOrder(req),status=req.body.status;
  if(old.payment_status==='creating')throw fail('Finish creating the Square link first.',409);
  if(!NEXT[old.status]?.includes(status))throw fail('That status change is not available.',409);
  if(['quoted','confirmed','cancelled'].includes(status)&&!req.manager)throw fail('Manager access required.',403);
  if(['production','ready','fulfilled'].includes(status)&&old.payment_status!=='paid')throw fail('Verified payment is required before production or fulfillment.',409);
  if(status==='quoted'&&!old.total_cents)throw fail('Set a quote before marking quoted.');
  if(status==='confirmed'&&old.payment_status!=='paid')throw fail('Verify payment with Square before confirming.',409);
  if(status==='cancelled'&&old.square_order_id)throw fail('Resolve the Square payment link and any refund before closing this order.',409);
  if(status==='fulfilled'&&old.square_order_id)throw fail('Use Square fulfillment sync to complete this paid pickup.',409);
  res.json(await save({...old,status},old.version,req.actor,`Status: ${status}`,req.body.request_id));
 }));
 router.post('/:id/payment-link',run(async(req,res)=>{
  if(!req.manager)throw fail('Manager access required.',403);
  let old=await getOrder(req);
  if(!['quoted'].includes(old.status)||!old.total_cents)throw fail('Save a quote before creating a payment link.',409);
  if(old.payment_url)return res.json(old);
  if(!square)throw fail('Square is not configured.',503);
  const location=configuredLocations().find(l=>l.id===old.location);if(!location)throw fail('Configure Square for this shop.',503);
  if(Date.parse(old.due_at)<=Date.now())throw fail('Pickup must be in the future.');
  if(!old.payment_key)old=await save({...old,payment_key:`special-${old.id}-${old.version}`,payment_status:'creating'},old.version,req.actor,'Square link creation started',req.body.request_id);
  const result=await square.checkout.paymentLinks.create({idempotencyKey:old.payment_key,order:{locationId:location.squareLocationId,referenceId:old.id,lineItems:[{name:`CHUNKi ${old.kind} order`,quantity:'1',note:`${old.quantity} items. ${old.details}`.slice(0,500),basePriceMoney:{amount:BigInt(old.total_cents),currency:'USD'}}],fulfillments:[{type:'PICKUP',state:'PROPOSED',pickupDetails:{scheduleType:'SCHEDULED',pickupAt:old.due_at,recipient:{displayName:old.name,emailAddress:old.email,phoneNumber:old.phone},note:`Special Order ${old.id}`}}]},checkoutOptions:{askForShippingAddress:false,allowTipping:false},prePopulatedData:{buyerEmail:old.email,buyerPhoneNumber:old.phone}});
  const link=result.paymentLink;
  if(!link?.url||!link.orderId||!/^https:\/\//.test(link.url))throw fail('Square did not return a payment link.',503);
  res.json(await save({...old,payment_url:link.url,square_order_id:link.orderId,square_location_id:location.squareLocationId,payment_status:'pending'},old.version,req.actor,'Square payment link created',eventUUID(old.payment_key)));
 }));
 async function reconcile(old,actor,requestId){
  const result=await square.orders.get({orderId:old.square_order_id});const o=result.order;
  if(!o||o.referenceId!==old.id||o.locationId!==old.square_location_id||Number(o.totalMoney?.amount)!==old.total_cents||o.totalMoney?.currency!=='USD')throw fail('Square order details do not match. Manager review required.',409);
  // Never infer payment from a browser redirect or a link being opened.
  const payments=await Promise.all([...new Set((o.tenders||[]).map(t=>t.paymentId).filter(Boolean))].map(paymentId=>square.payments.get({paymentId})));
  const verified=payments.map(p=>p.payment).filter(p=>p?.status==='COMPLETED'&&p.orderId===o.id&&p.locationId===old.square_location_id&&p.amountMoney?.currency==='USD');
  const refunded=Number(o.returnAmounts?.totalMoney?.amount||0)>0||verified.some(p=>Number(p.refundedMoney?.amount||0)>0);
  const paid=verified.reduce((sum,p)=>sum+Number(p.amountMoney?.amount||0)-Number(p.refundedMoney?.amount||0),0)>=old.total_cents&&Number(o.netAmountDueMoney?.amount)===0&&!refunded&&o.state!=='CANCELED';
  if(refunded||o.state==='CANCELED'){return await save({...old,payment_status:'review'},old.version,actor,'Square cancellation or refund: manager review required',requestId);}
  const fulfilled=(o.fulfillments||[]).some(f=>f.type==='PICKUP'&&f.state==='COMPLETED');
  const status=paid?(fulfilled?'fulfilled':['quoted','inquiry'].includes(old.status)?'confirmed':old.status):old.status;
  return save({...old,status,payment_status:paid?'paid':'pending'},old.version,actor,'Square payment and fulfillment checked',requestId);
 }
 router.post('/:id/sync',run(async(req,res)=>{
  const old=await getOrder(req);if(!old.square_order_id||!square)throw fail('Create a Square payment link first.');
  res.json(await reconcile(old,req.actor,req.body.request_id));
 }));
 return router;
};
module.exports.clean=clean;
module.exports.STATES=STATES;
