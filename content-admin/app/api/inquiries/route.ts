import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { hasAdminSession } from "@/lib/admin-auth";
import { readBoundedRequestBody, UploadTooLargeError } from "@/lib/image-upload";
import { validatePublicInquiry } from "@/lib/public-inquiry-validation";
import { listPublicInquiries, savePublicInquiry } from "@/lib/public-inquiry-store";
export const runtime="nodejs";
const headers={"Cache-Control":"no-store"};
// shortcut: per-instance burst limit; use host rate limits for multi-instance deployments.
const attempts=new Map<string,{count:number;until:number}>();
export async function POST(request:Request){
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site"||(origin&&origin!==new URL(request.url).origin))return NextResponse.json({error:"Forbidden"},{status:403,headers});
  if(!request.headers.get("content-type")?.startsWith("application/json"))return NextResponse.json({error:"JSON required"},{status:415,headers});
  const now=Date.now();for(const [key,value]of attempts)if(value.until<now)attempts.delete(key);
  const key=createHash("sha256").update(request.headers.get("x-forwarded-for")?.split(",")[0]||"local").digest("hex");
  const limit=attempts.get(key)||{count:0,until:now+60000};attempts.set(key,limit);
  if(++limit.count>10)return NextResponse.json({error:"Too many requests"},{status:429,headers:{...headers,"Retry-After":"60"}});
  let input:Record<string,unknown>;
  try{input=JSON.parse(new TextDecoder().decode(await readBoundedRequestBody(request,16000)));if(!input||typeof input!=="object"||Array.isArray(input))throw new Error();}
  catch(error){return NextResponse.json({error:"Invalid request"},{status:error instanceof UploadTooLargeError?413:400,headers});}
  let item;
  try{item=validatePublicInquiry(input);}catch{return NextResponse.json({error:"Kontrollera uppgifterna och försök igen."},{status:400,headers});}
  try{await savePublicInquiry(item);return NextResponse.json({ok:true},{status:201,headers});}
  catch{console.error("Public inquiry storage unavailable");return NextResponse.json({error:"Kunde inte spara. Försök igen."},{status:503,headers});}
}
export async function GET(){
  if(!(await hasAdminSession()))return NextResponse.json({error:"Unauthorized"},{status:401,headers});
  try{return NextResponse.json({items:await listPublicInquiries()},{headers});}catch{return NextResponse.json({error:"Kunde inte hämta inkorgen."},{status:503,headers});}
}
