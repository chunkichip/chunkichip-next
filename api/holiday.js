const express = require('express');
const crypto = require('crypto');
const PACKAGES = [
 {key:'full',size:16,price:6500,name:'16 Full-Size Holiday Cookies',flavors:['Chocolate Chip','Hershey’s Brownie','Peanut Butter Cup','M&M’s','Cookies & Cream','Birthday Cake']},
 {key:'mini',size:60,price:5500,name:'60 Holiday Chiptinis',flavors:['Chocolate Chip','M&M’s','Holiday Sprinkle Sugar']},
];
const DEADLINE = Date.parse('2026-12-24T17:00:00-05:00');
const DAYS = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
const HOURS = {WED:[11,17],THU:[11,19],FRI:[11,19],SAT:[11,19],SUN:[11,17]};
function slots(now = Date.now()) {
 const local = Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(p=>[p.type,p.value]));
 const day = Date.UTC(+local.year,+local.month-1,+local.day);
 const earliest = day + (+local.hour >= 17 ? 2 : 1)*86400000;
 const result=[];
 for(let d=earliest;d<Date.UTC(2026,11,25);d+=86400000){
  const hours=HOURS[DAYS[new Date(d).getUTCDay()]];if(!hours)continue;
  const date=new Date(d).toISOString().slice(0,10);
  for(let minute=hours[0]*60;minute<=hours[1]*60;minute+=30){
   result.push(new Date(`${date}T${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}:00-05:00`).toISOString());
  }
 }
 return result;
}
function validate(body, now = Date.now()) {
  if (now >= DEADLINE || !slots(now).length) throw new Error('Holiday platter ordering is closed.');
  const pack=PACKAGES.find(p=>p.key===body.packageKey);if(!pack)throw new Error('Choose a holiday platter.');
  const FLAVORS=pack.flavors;
  if (!slots(now).includes(body.pickupAt)) throw new Error('Choose an available pickup time. Order before 5 PM for next-day pickup.');
  const quantities = body.flavors;
  if (!quantities || Array.isArray(quantities) || typeof quantities !== 'object' || Object.keys(quantities).some(name => !FLAVORS.includes(name))) throw new Error('Choose from the platter flavors.');
  const counts = FLAVORS.map(name => ({name, count:quantities[name] ?? 0}));
  if (counts.some(f => typeof f.count !== 'number' || !Number.isInteger(f.count) || f.count < 0 || f.count > pack.size || (pack.key==='full' && f.count % 4)) || counts.reduce((n,f) => n+f.count,0) !== pack.size) throw new Error(`Choose ${pack.size} cookies${pack.key==='full'?' in groups of four':''}.`);
  if(pack.key==='mini'){const selected=counts.filter(f=>f.count);if(!selected.every(f=>f.count===60/selected.length))throw new Error('Choose 60 of one flavor, 30 each of two, or 20 each of all three.');}
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g,' ') : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const digits = typeof body.phone === 'string' ? body.phone.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'') : '';
  if (!name || name.length > 100 || !/\p{L}/u.test(name) || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || !/^\d{10}$/.test(digits)) throw new Error('Enter your name, email, and a valid US phone number.');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.attemptId || '')) throw new Error('Refresh the page and try again.');
  return {pack,counts:counts.filter(f=>f.count),name,email,phone:'+1'+digits,pickupAt:body.pickupAt};
}
module.exports = function holiday({square,configuredLocations,searchCatalog,now=Date.now}) {
  const router=express.Router();const limits=new Map();
  router.get('/menu',(_req,res)=>{const available=slots(now());res.set('Cache-Control','no-store').json({open:available.length>0 && now()<DEADLINE,packages:PACKAGES,slots:available});});
  router.post('/checkout',async(req,res)=>{
    let chosen;
    try {chosen=validate(req.body || {},now());}catch(e){return res.status(400).json({error:e.message});}
    const time=now();for(const [k,v] of limits)if(v.until<time)limits.delete(k);
    const key=req.socket.remoteAddress || 'unknown';const rate=limits.get(key)||{until:time+60000,count:0};limits.set(key,rate);
    if(++rate.count>20)return res.status(429).json({error:'Please wait a minute before trying again.'});
    if(!square)return res.status(503).json({error:'Online ordering is temporarily unavailable. Please call the shop.'});
    try {
      const location=configuredLocations().find(l=>l.id==='milford');if(!location)throw new Error('Milford unavailable');
      const [catalog,details]=await Promise.all([searchCatalog(['ITEM']),square.locations.get({locationId:location.squareLocationId})]);
      if(details.location?.status!=='ACTIVE')throw new Error('Milford unavailable');
      // Use the same catalog tax assignments as the shop's standard cookie boxes.
      const donor=catalog.find(item=>!item.isDeleted && !item.itemData?.isArchived && /^\d+\s+cookie\s+box$/i.test(item.itemData?.name || '') && !(item.absentAtLocationIds || []).includes(location.squareLocationId) && (item.presentAtAllLocations!==false || (item.presentAtLocationIds || []).includes(location.squareLocationId)));
      if(!donor)throw new Error('Cookie catalog unavailable');
      const notes=`HOLIDAY PLATTER · ${chosen.pack.size} ${chosen.pack.key==='mini'?'Chiptinis':'full-size cookies'}. Flavors: ${chosen.counts.map(f=>`${f.count} ${f.name}`).join(', ')}. Holiday platter, red ribbon and Happy Holidays sticker.`;
      const taxes=(donor.itemData.taxIds || []).map(id=>({uid:id,catalogObjectId:id,scope:'ORDER'}));
      const idempotencyKey=crypto.createHash('sha256').update(JSON.stringify({attempt:req.body.attemptId,...chosen})).digest('hex');
      // Square populates buyer contacts from the pickup recipient; buyerEmail conflicts with fulfillments.
      const result=await square.checkout.paymentLinks.create({idempotencyKey,
        order:{locationId:location.squareLocationId,source:{name:'Online Order'},referenceId:'Holiday Platters 2026',ticketName:chosen.name,
          lineItems:[{name:chosen.pack.name,quantity:'1',basePriceMoney:{amount:BigInt(chosen.pack.price),currency:'USD'},note:notes}],
          ...(taxes.length?{taxes}:{}),fulfillments:[{uid:'holiday-pickup',type:'PICKUP',state:'PROPOSED',pickupDetails:{recipient:{displayName:chosen.name,emailAddress:chosen.email,phoneNumber:chosen.phone},scheduleType:'SCHEDULED',pickupAt:chosen.pickupAt,note:notes}}]},
        checkoutOptions:{enableLoyalty:true,askForShippingAddress:false,redirectUrl:'https://chunkichip.com/success'},description:'Holiday platter · Milford pickup',paymentNote:notes});
      if(!result.paymentLink?.url)throw new Error('Missing checkout URL');res.json({url:result.paymentLink.url});
    }catch(e){
      // Log Square's validation codes and fields without customer contact data.
      const errors=e.errors || e.body?.errors || [];
      console.error('Holiday platter checkout failed:',JSON.stringify({status:e.statusCode,errors:errors.map(({code,field})=>({code,field})),message:errors.length?undefined:e.message}));
      res.status(502).json({error:'Could not open checkout. Please retry or call (603) 554-8571.'});
    }
  });return router;
};
module.exports.validate=validate;module.exports.slots=slots;module.exports.PACKAGES=PACKAGES;
