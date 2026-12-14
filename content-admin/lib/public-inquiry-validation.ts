import { createHash } from "node:crypto";
export type PublicInquiry = {id:string;kind:"contact"|"newsletter";createdAt:string;email:string;name:string;phone:string;topic:string;message:string;locale:"sv"|"en";consent:true};
export function validatePublicInquiry(input:Record<string,unknown>):PublicInquiry {
  const kind=input.kind;
  if(kind!=="contact"&&kind!=="newsletter") throw new Error("Invalid form");
  const text=(key:string,max:number,required=false)=>{
    const value=typeof input[key]==="string"?(input[key] as string).trim():"";
    if(value.length>max || (required&&!value)) throw new Error("Invalid "+key);
    return value;
  };
  const email=text("email",254,true).toLowerCase();
  if(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)||input.consent!==true||input.website) throw new Error("Invalid email or consent");
  const id=kind==="newsletter"?createHash("sha256").update(email).digest("hex"):String(input.id||"");
  if(kind==="contact"&&!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) throw new Error("Invalid request");
  return {id,kind,createdAt:new Date().toISOString(),email,name:text("name",120,kind==="contact"),phone:text("phone",40),topic:text("topic",100),message:text("message",5000,kind==="contact"),locale:input.locale==="en"?"en":"sv",consent:true};
}
