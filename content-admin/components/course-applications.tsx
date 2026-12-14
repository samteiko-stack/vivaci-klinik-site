"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import type { CourseApplication } from "@/lib/course-application-validation";

const roles: Record<string,string> = { doctor:"Läkare", dentist:"Tandläkare", nurse:"Sjuksköterska", therapist:"Hudterapeut", manager:"Klinikchef", other:"Annat" };
export function CourseApplications({ course }: { course?: string }) {
  const [items,setItems] = useState<CourseApplication[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [refresh,setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    fetch(`/api/course-applications${course?`?course=${encodeURIComponent(course)}`:""}`, {signal:controller.signal,cache:"no-store"})
      .then(async response => { if (!response.ok) throw new Error(response.status===401?"Logga in igen för att se anmälningar.":"Kunde inte hämta anmälningar."); return response.json(); })
      .then(data => setItems(data.applications))
      .catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  },[course,refresh]);
  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">{course?"Ansökningar till den här utbildningen.":"De senaste 100 ansökningarna till alla utbildningar."}</p><Button className="w-fit" variant="outline" size="sm" disabled={loading} onClick={() => setRefresh(value=>value+1)}>Uppdatera</Button></div>
    <div>
      {loading?<p className="text-sm text-muted-foreground" role="status">Hämtar anmälningar…</p>:error?<p role="alert" className="text-sm text-destructive">{error}</p>:items.length===0?<p className="text-sm text-muted-foreground">Inga anmälningar ännu.</p>:<Accordion>
        {items.map(item=><AccordionItem key={item.id} value={item.id}><AccordionTrigger><span className="flex flex-wrap items-center gap-2">{item.name}<span className="text-muted-foreground">{item.courseTitle}</span><Badge variant="secondary">{item.waitlist?"Reservlista":item.date?new Date(`${item.date}T12:00:00Z`).toLocaleDateString("sv-SE"):"Intresseanmälan"}</Badge></span></AccordionTrigger><AccordionContent><dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">E-post</dt><dd><a href={`mailto:${item.email}`}>{item.email}</a></dd></div>
          <div><dt className="text-muted-foreground">Telefon</dt><dd><a href={`tel:${item.phone.replace(/[^+\d]/g,"")}`}>{item.phone}</a></dd></div>
          <div><dt className="text-muted-foreground">Klinik</dt><dd>{item.organisation}</dd></div><div><dt className="text-muted-foreground">Yrkesroll</dt><dd>{roles[item.role]||item.role}</dd></div>
          <div><dt className="text-muted-foreground">Tid</dt><dd>{item.time||"Ej fastställd"}</dd></div><div><dt className="text-muted-foreground">Mottagen</dt><dd>{new Date(item.createdAt).toLocaleString("sv-SE")}</dd></div>
          {item.message&&<div className="sm:col-span-2"><dt className="text-muted-foreground">Meddelande</dt><dd className="whitespace-pre-wrap">{item.message}</dd></div>}
        </dl></AccordionContent></AccordionItem>)}
      </Accordion>}
    </div>
  </div>;
}
