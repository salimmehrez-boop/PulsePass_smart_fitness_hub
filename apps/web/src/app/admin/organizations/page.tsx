'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  createOrganization,
  fundOrganizationMember,
  getOrganizationMembers,
  getOrganizations,
  inviteOrganizationMember,
  type Organization,
  type OrganizationMember,
} from '@pulsepass/api-client';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Building2, UserPlus, Wallet } from 'lucide-react';

const inputClass =
  'w-full rounded-xl border border-kt-border bg-kt-surface px-4 py-3 font-kt-mono text-sm text-white outline-none focus:border-kt-tertiary';

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadOrganizations() {
    const data = await getOrganizations();
    setOrganizations(data);
    setSelectedId(current => current || data[0]?.id || '');
  }

  async function loadMembers(id: string) {
    if (!id) return setMembers([]);
    setMembers(await getOrganizationMembers(id));
  }

  useEffect(() => {
    loadOrganizations().catch(error => setMessage(error instanceof Error ? error.message : 'Erreur'));
  }, []);

  useEffect(() => {
    loadMembers(selectedId).catch(error => setMessage(error instanceof Error ? error.message : 'Erreur'));
  }, [selectedId]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const organization = await createOrganization({
        name: String(form.get('name')),
        slug: String(form.get('slug')),
        allowedEmailDomains: String(form.get('domain') || '').split(',').map(v => v.trim()).filter(Boolean),
      });
      event.currentTarget.reset();
      await loadOrganizations();
      setSelectedId(organization.id);
      setMessage('Entreprise créée avec les conditions commerciales PulsePass.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Création impossible');
    } finally {
      setBusy(false);
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await inviteOrganizationMember(selectedId, {
        email: String(form.get('email')),
        role: String(form.get('role')) as 'EMPLOYEE' | 'ADMIN',
      });
      event.currentTarget.reset();
      setMessage(`Invitation créée. Token à transmettre: ${result.invitationToken}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Invitation impossible');
    } finally {
      setBusy(false);
    }
  }

  async function fund(member: OrganizationMember) {
    const organization = organizations.find(item => item.id === selectedId);
    if (!organization) return;
    setBusy(true);
    try {
      await fundOrganizationMember(selectedId, member.id, organization.employerContribution);
      setMessage(`${organization.employerContribution} MAD crédités pour ${member.user.email}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Crédit impossible');
    } finally {
      setBusy(false);
    }
  }

  const selected = organizations.find(item => item.id === selectedId);

  return (
    <>
      <PageHeader title="Entreprises" subtitle="Contrats, éligibilité et financement employeur" />
      <div className="grid gap-6 p-8 xl:grid-cols-[360px_1fr]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-kt-display text-lg font-bold text-white">Nouvelle entreprise</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input className={inputClass} name="name" placeholder="Raison sociale" required />
              <input className={inputClass} name="slug" placeholder="identifiant-entreprise" pattern="[a-z0-9-]+" required />
              <input className={inputClass} name="domain" placeholder="domaine.ma, filiale.ma" />
              <Button type="submit" disabled={busy} leftIcon={<Building2 size={15} />}>Créer</Button>
            </form>
          </Card>

          <Card>
            <h2 className="mb-3 font-kt-display text-lg font-bold text-white">Portefeuille entreprises</h2>
            <div className="space-y-2">
              {organizations.map(organization => (
                <button
                  key={organization.id}
                  onClick={() => setSelectedId(organization.id)}
                  className={`w-full rounded-xl border px-4 py-3 text-left ${selectedId === organization.id ? 'border-kt-tertiary bg-kt-tertiary/10' : 'border-kt-border bg-kt-surface'}`}
                >
                  <p className="font-kt-body text-sm font-semibold text-white">{organization.name}</p>
                  <p className="font-kt-mono text-xs text-kt-on-surface-variant">{organization._count?.members ?? 0} employés · {organization.status}</p>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {message && <div className="rounded-xl border border-kt-tertiary/30 bg-kt-tertiary/10 p-4 font-kt-mono text-xs text-kt-tertiary">{message}</div>}
          {selected && (
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2"><h2 className="font-kt-display text-2xl font-bold text-white">{selected.name}</h2><Badge variant="info">{selected.status}</Badge></div>
                  <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{selected.slug}</p>
                </div>
                <div className="grid grid-cols-3 gap-5 text-right">
                  <Metric label="Employeur" value={`${selected.employerContribution} MAD`} />
                  <Metric label="Employé" value={`${selected.employeeContribution} MAD`} />
                  <Metric label="Plafond" value={`${selected.monthlyWalletCap} MAD`} />
                </div>
              </div>
            </Card>
          )}

          {selected && (
            <Card>
              <h2 className="mb-4 font-kt-display text-lg font-bold text-white">Inviter un collaborateur</h2>
              <form onSubmit={handleInvite} className="flex gap-3">
                <input className={inputClass} type="email" name="email" placeholder="collaborateur@entreprise.ma" required />
                <select className={inputClass} name="role" defaultValue="EMPLOYEE"><option value="EMPLOYEE">Employé</option><option value="ADMIN">Administrateur RH</option></select>
                <Button type="submit" disabled={busy} leftIcon={<UserPlus size={15} />}>Inviter</Button>
              </form>
            </Card>
          )}

          <Card padding="sm">
            <div className="divide-y divide-kt-border">
              {members.map(member => (
                <div key={member.id} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-kt-body text-sm font-semibold text-white">{[member.user.firstName, member.user.lastName].filter(Boolean).join(' ') || member.user.email}</p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">{member.user.email} · {member.role} · {member.status}</p>
                  </div>
                  <Button variant="secondary" size="sm" disabled={busy || member.status !== 'ACTIVE'} onClick={() => fund(member)} leftIcon={<Wallet size={14} />}>
                    Créditer {selected?.employerContribution ?? 0} MAD
                  </Button>
                </div>
              ))}
              {members.length === 0 && <p className="p-6 text-center font-kt-mono text-sm text-kt-on-surface-variant">Aucun collaborateur actif.</p>}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div><p className="font-kt-mono text-[10px] uppercase text-kt-on-surface-variant">{label}</p><p className="font-kt-display text-lg font-bold text-white">{value}</p></div>;
}
