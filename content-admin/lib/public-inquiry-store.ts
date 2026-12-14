import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { REPO_ROOT } from "./content-path";
import type { PublicInquiry } from "./public-inquiry-validation";
let schema:Promise<unknown>|null=null;
async function database(){
  const sql=neon(process.env.DATABASE_URL!);
  schema??=sql`CREATE TABLE IF NOT EXISTS public_inquiries (id TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), kind TEXT NOT NULL, data JSONB NOT NULL)`.catch(error=>{schema=null;throw error;});
  await schema;return sql;
}
function directory(){if(process.env.VERCEL==="1")throw new Error("Durable inquiry storage not configured");return path.join(REPO_ROOT,".vivaci-private","inquiries");}
export async function savePublicInquiry(item:PublicInquiry){
  if(process.env.DATABASE_URL){const sql=await database();await sql`INSERT INTO public_inquiries (id,kind,data) VALUES (${item.id},${item.kind},${JSON.stringify(item)}::jsonb) ON CONFLICT (id) DO NOTHING`;return;}
  const dir=directory();await fs.mkdir(dir,{recursive:true,mode:0o700});
  const temporary=path.join(dir,randomUUID()+".tmp");await fs.writeFile(temporary,JSON.stringify(item),{mode:0o600});
  try{await fs.link(temporary,path.join(dir,item.id+".json"));}catch(error){if((error as NodeJS.ErrnoException).code!=="EEXIST")throw error;}finally{await fs.rm(temporary,{force:true});}
}
export async function listPublicInquiries():Promise<PublicInquiry[]>{
  if(process.env.DATABASE_URL){const sql=await database();const rows=await sql`SELECT data FROM public_inquiries ORDER BY created_at DESC LIMIT 200`;return rows.map(row=>row.data as PublicInquiry);}
  const dir=directory();const files=await fs.readdir(dir).catch((error:NodeJS.ErrnoException)=>{if(error.code==="ENOENT")return [];throw error;});
  const rows=await Promise.all(files.filter(file=>/^[a-f0-9-]+\.json$/i.test(file)).map(async file=>JSON.parse(await fs.readFile(path.join(dir,file),"utf8")) as PublicInquiry));
  return rows.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,200);
}
