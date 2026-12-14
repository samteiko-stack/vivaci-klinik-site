import { hasAdminSession } from "@/lib/admin-auth";
import { readCampaign } from "@/lib/campaign-store";
import { renderCampaign } from "@/lib/campaign-html";
import { getContentDocument } from "@/lib/content-db";
import type { Campaign } from "@/lib/campaign";
export const dynamic = "force-dynamic";
export async function GET(req: Request, ctx: {params:Promise<{id:string}>}) {
  const url = new URL(req.url);
  const preview = url.searchParams.get("preview") === "1" && await hasAdminSession();
  const doc = await readCampaign((await ctx.params).id);
  if (!doc || (!preview && (!doc.data.published || (doc.data.expiresAt && doc.data.expiresAt < new Date().toLocaleDateString("sv-SE", {timeZone:"Europe/Stockholm"}))))) return new Response("Kampanjen är inte tillgänglig",{status:404});
  const english = url.searchParams.get("lang") === "en";
  let data = doc.data;
  if (english) {
    const translated = await getContentDocument("campaigns","",doc.id,"en");
    if (!translated || translated.sourceRevision !== doc.revision) return new Response("English translation is being prepared. Please try again shortly.",{status:503,headers:{"Retry-After":"30"}});
    data = translated.data as unknown as Campaign;
  }
  return new Response(renderCampaign({...data,bookingServiceId:doc.data.bookingServiceId},{campaignId:doc.id,preview,english,localPreview:process.env.NODE_ENV === "development"}),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store"}});
}
