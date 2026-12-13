const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('crypto');
const {validate}=require('../hoodies');
const buyer={name:'Alex Baker',email:'alex@example.com',phone:'6035550123',acknowledged:true,attemptId:crypto.randomUUID()};
test('hoodie checkout keeps the advertised size prices and ignores client-supplied prices',()=>{
 for(const size of ['XS','S','M','L','XL','2XL','3XL']){
  const order=validate({...buyer,size,amount:1,price:1});
  assert.equal(order.amount,['2XL','3XL'].includes(size)?4999:3999);
 }
 for(const size of ['4XL','', '__proto__'])assert.throws(()=>validate({...buyer,size}));
 assert.throws(()=>validate({...buyer,size:'M',acknowledged:false}));
});
