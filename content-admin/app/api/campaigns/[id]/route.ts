import { after, NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { readCampaign, saveCampaign } from "@/lib/campaign-store";
import { contentWriteErrorStatus } from "@/lib/content-write-guard";
import { syncEnglishTranslation } from "@/lib/content-translation";
type Context = { params: Promise<{id:string}> };
export async function GET(_req: Request, ctx: Context) {
  if (!(await hasAdminSession())) return NextResponse.json({error:"Unauthorized"},{status:401});
  const doc = await readCampaign((await ctx.params).id);
  return NextResponse.json(doc ?? {error:"Not found"},{status:doc?200:404,headers:{"Cache-Control":"no-store"}});
}
export async function PUT(req: Request, ctx: Context) {
  if (!(await hasAdminSession())) return NextResponse.json({error:"Unauthorized"},{status:401});
  const revision = req.headers.get("if-match");
  if (!revision) return NextResponse.json({error:"Ladda om kampanjen före sparande"},{status:428});
  try {
    if (Number(req.headers.get("content-length")) > 250000) throw new Error("Kampanjen är för stor");
    const raw = await req.text();
    if (raw.length > 250000) throw new Error("Kampanjen är för stor");
    const result = await saveCampaign((await ctx.params).id, JSON.parse(raw), revision);
    after(() => syncEnglishTranslation("campaigns", "", result.id, result.data as unknown as Record<string,unknown>,result.revision));
    return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Kunde inte spara"},{status:contentWriteErrorStatus(e)}); }
}
