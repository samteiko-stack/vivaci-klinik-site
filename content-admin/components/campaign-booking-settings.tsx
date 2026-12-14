'use client';
import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import type { BookingService } from '@/lib/bokadirekt';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function CampaignBookingSettings({ serviceId, onChange }: { serviceId?: number; onChange: (id: number | undefined) => void }) {
  const [services, setServices] = useState<BookingService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch('/api/booking/services', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setServices(body.services);
      })
      .catch(error => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Kunde inte hämta tjänster.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  const service = services.find(item => item.id === serviceId);
  return <Card><CardHeader><CardTitle>Bokadirekt</CardTitle><CardDescription>Koppla kampanjen till rätt tjänst hos Vivaci Klinik.</CardDescription></CardHeader><CardContent className="space-y-5">
    <div className="space-y-2"><Label htmlFor="booking-service" className="text-muted-foreground">Tjänst</Label>
      <Select value={serviceId ? String(serviceId) : 'none'} onValueChange={value => onChange(value === 'none' || !value ? undefined : Number(value))} disabled={loading}>
        <SelectTrigger id="booking-service" className="w-full"><SelectValue>{loading ? 'Hämtar tjänster…' : service?.name || 'Välj tjänst'}</SelectValue></SelectTrigger>
        <SelectContent><SelectItem value="none">Välj tjänst</SelectItem>{services.map(item => <SelectItem key={item.id} value={String(item.id)}>{item.name} · {item.duration} min · {item.price} kr</SelectItem>)}</SelectContent>
      </Select>
      {service && <p className="text-sm text-muted-foreground">{service.duration} minuter · {service.price.toLocaleString('sv-SE')} kr enligt Bokadirekt. Kontrollera att tjänsten och priset stämmer med erbjudandet.</p>}
    </div>
    {error && <Alert variant="destructive"><AlertDescription>{error}<Button variant="link" onClick={() => setAttempt(value => value + 1)}><RefreshCw />Försök igen</Button></AlertDescription></Alert>}
    <div className="space-y-3 rounded-md border p-4"><p className="text-sm font-medium">Bokadirekt behöver anslutas</p><p className="text-sm text-muted-foreground">Lediga tider kan förhandsgranskas när du valt en tjänst och sparat. Bokningsbehörigheten behöver verifieras i klinikens konto före aktivering.</p><Button variant="outline" nativeButton={false} render={<a href="https://konto.bokadirekt.se/login" target="_blank" rel="noreferrer" />}><ExternalLink />Logga in på Bokadirekt</Button></div>
  </CardContent></Card>;
}
