import assert from 'node:assert/strict';
import test from 'node:test';
import {validatePublicInquiry} from '../lib/public-inquiry-validation.ts';
const contact={id:'f98d7d0f-8466-4459-9290-284f24b72e9b',kind:'contact',name:'QA visitor',email:'qa@example.invalid',message:'Local form verification',consent:true};
test('contact submissions validate required fields and retain messages as plain text',()=>{
 const result=validatePublicInquiry({...contact,message:'<script>plain text</script>'});assert.equal(result.message,'<script>plain text</script>');assert.equal(result.kind,'contact');
 for(const change of [{consent:false},{email:'invalid'},{name:''},{message:''},{message:'x'.repeat(5001)},{website:'bot'},{id:'../../file'},{kind:'unknown'}])assert.throws(()=>validatePublicInquiry({...contact,...change}));
});
test('newsletter signup IDs are stable and case-insensitive without accepting arbitrary file IDs',()=>{
 const first=validatePublicInquiry({kind:'newsletter',email:' QA@Example.invalid ',consent:true,id:'../../file'});
 const second=validatePublicInquiry({kind:'newsletter',email:'qa@example.invalid',consent:true});
 assert.equal(first.id,second.id);assert.match(first.id,/^[a-f0-9]{64}$/);assert.equal(first.email,'qa@example.invalid');assert.throws(()=>validatePublicInquiry({kind:'newsletter',email:'qa@example.invalid',consent:false}));
});
