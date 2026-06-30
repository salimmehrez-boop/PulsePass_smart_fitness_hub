'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getPartnerFacilities, updatePartnerFacility, type PartnerFacility } from '@pulsepass/api-client';
import { Settings, Pencil, Check, X, MapPin, Building2 } from 'lucide-react';

export default function PartnerFacilitiesPage() {
  const [facilities, setFacilities] = useState<PartnerFacility[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', address: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getPartnerFacilities().then(setFacilities).catch(() => {}).finally(() => setLoading(false));
  }, []);

  function startEdit(f: PartnerFacility) {
    setEditing(f.id);
    setForm({ name: f.name, description: f.description ?? '', address: f.address });
  }

  async function handleSave(facilityId: string) {
    setSaving(true);
    try {
      await updatePartnerFacility(facilityId, form);
      setEditing(null);
      setFacilities(await getPartnerFacilities());
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <><PageHeader title="Parametres salles" /><PageSkeleton cards={0} rows={3} /></>;

  return (
    <>
      <PageHeader
        title="Parametres salles"
        subtitle={`${facilities.length} salle${facilities.length > 1 ? 's' : ''} geree${facilities.length > 1 ? 's' : ''}`}
      />

      <div className="p-8">
        {facilities.length === 0 ? (
          <EmptyState icon={Building2} title="Aucune salle" description="Aucune salle n'est encore associee a votre compte partenaire." />
        ) : (
          <div className="space-y-4">
            {facilities.map((f) => (
              <Card key={f.id}>
                {editing === f.id ? (
                  /* Edit mode */
                  <div>
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="font-kt-display text-base font-bold text-white">Modifier la salle</h3>
                      <Button variant="ghost" size="sm" leftIcon={<X size={14} />} onClick={() => setEditing(null)}>
                        Annuler
                      </Button>
                    </div>
                    <div className="space-y-4">
                      <Input label="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                      <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                      <Input label="Adresse" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} leftIcon={<MapPin size={14} />} />
                      <Button
                        onClick={() => handleSave(f.id)}
                        disabled={saving}
                        leftIcon={<Check size={14} />}
                        size="sm"
                      >
                        {saving ? 'Enregistrement...' : 'Enregistrer'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* View mode */
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-kt-warning/15 text-kt-warning">
                        <Building2 size={20} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-kt-display text-lg font-bold text-white">{f.name}</h3>
                        {f.description && (
                          <p className="mt-1 font-kt-body text-sm text-kt-on-surface-variant leading-relaxed">{f.description}</p>
                        )}
                        <div className="mt-2 flex items-center gap-1.5 text-kt-on-surface-variant">
                          <MapPin size={12} aria-hidden="true" />
                          <p className="font-kt-mono text-xs">{f.address}</p>
                        </div>
                        {f.amenities.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {f.amenities.map((a) => (
                              <span key={a} className="rounded-full bg-kt-primary/10 px-2.5 py-1 font-kt-mono text-xs font-semibold text-kt-primary">
                                {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Pencil size={13} />}
                      onClick={() => startEdit(f)}
                      className="shrink-0"
                    >
                      Modifier
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
