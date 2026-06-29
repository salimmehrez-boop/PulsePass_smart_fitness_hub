'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { getPartnerFacilities, updatePartnerFacility, type PartnerFacility } from '@pulsepass/api-client';

export default function PartnerFacilitiesPage() {
  const [facilities, setFacilities] = useState<PartnerFacility[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', address: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try { setFacilities(await getPartnerFacilities()); } catch {}
      finally { setLoading(false); }
    }
    fetch();
  }, []);

  function startEdit(f: PartnerFacility) { setEditing(f.id); setForm({ name: f.name, description: f.description ?? '', address: f.address }); }

  async function handleSave(facilityId: string) {
    await updatePartnerFacility(facilityId, form);
    setEditing(null);
    setFacilities(await getPartnerFacilities());
  }

  return (
    <>
      <PageHeader title="Parametres salles" subtitle={`${facilities.length} salle${facilities.length > 1 ? 's' : ''}`} />
      <div className="p-8">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card>
        : facilities.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucune salle.</p></Card>
        : <div className="space-y-4">
          {facilities.map((f) => (
            <Card key={f.id}>
              {editing === f.id ? (
                <div className="space-y-4">
                  <Input label="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  <Input label="Adresse" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  <div className="flex gap-3">
                    <Button onClick={() => handleSave(f.id)}>Enregistrer</Button>
                    <Button variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-kt-display text-lg font-bold text-white">{f.name}</h3>
                    {f.description && <p className="mt-1 font-kt-body text-sm text-kt-on-surface-variant">{f.description}</p>}
                    <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{f.address}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {f.amenities.map((a) => <span key={a} className="rounded-full bg-kt-primary/10 px-2.5 py-1 font-kt-mono text-xs text-kt-primary">{a}</span>)}
                    </div>
                  </div>
                  <Button variant="secondary" onClick={() => startEdit(f)}>Modifier</Button>
                </div>
              )}
            </Card>
          ))}
        </div>}
      </div>
    </>
  );
}
