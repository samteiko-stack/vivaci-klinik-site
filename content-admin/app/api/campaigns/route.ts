import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { createCampaign, listCampaigns } from "@/lib/campaign-store";
import { contentWriteErrorStatus } from "@/lib/content-write-guard";
export async function GET() {
  if (!(await hasAdminSession())) return NextResponse.json({error:"Unauthorized"},{status:401});
  return NextResponse.json({campaigns: await listCampaigns()},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req: Request) {
  if (!(await hasAdminSession())) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const raw = await req.text();
    if (raw.length > 2000) throw new Error("För stor förfrågan");
    const body = JSON.parse(raw);
    if (typeof body.title !== "string" || !body.title.trim() || body.title.length > 200 || (body.sourceId !== undefined && typeof body.sourceId !== "string")) throw new Error("Ange ett kampanjnamn (max 200 tecken)");
    return NextResponse.json(await createCampaign(body.title.trim(), body.sourceId), {status:201});
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Kunde inte skapa kampanj"},{status:contentWriteErrorStatus(e)}); }
}
