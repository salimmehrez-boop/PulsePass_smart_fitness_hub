'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  getEvent, registerForEvent, getMyRegistration, cancelRegistration,
  getWallPosts, createWallPost, likeWallPost,
  getCarpoolOffers,
  getTrainingPack, subscribeTrainingPack, completeTrainingSession,
  type EventItem, type EventRegistration, type WallPost,
  type CarpoolOffer, type TrainingPack,
} from '@pulsepass/api-client';
import '@/lib/api';

export default function EventDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [event, setEvent] = useState<EventItem | null>(null);
  const [reg, setReg] = useState<EventRegistration | null>(null);
  const [wallPosts, setWallPosts] = useState<WallPost[]>([]);
  const [carpoolOffers, setCarpoolOffers] = useState<CarpoolOffer[]>([]);
  const [trainingPack, setTrainingPack] = useState<TrainingPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'details' | 'wall' | 'carpool' | 'training'>('details');
  const [wallText, setWallText] = useState('');

  useEffect(() => {
    async function fetch() {
      try {
        const [evt, myReg, posts] = await Promise.all([
          getEvent(id),
          getMyRegistration(id).catch(() => null),
          getWallPosts(id, { limit: 20 }).catch(() => []),
        ]);
        setEvent(evt);
        setReg(myReg);
        setWallPosts(posts);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [id]);

  async function handleRegister() {
    try { setReg(await registerForEvent(id)); } catch {}
  }

  async function handleCancelReg() {
    if (!reg) return;
    try { await cancelRegistration(id, reg.id); setReg(null); } catch {}
  }

  async function handleWallPost() {
    if (!wallText.trim()) return;
    const post = await createWallPost(id, wallText.trim());
    setWallPosts([post, ...wallPosts]);
    setWallText('');
  }

  async function handleLike(postId: string) {
    await likeWallPost(id, postId);
    setWallPosts(prev => prev.map(p => p.id === postId ? { ...p, likeCount: p.likeCount + 1, liked: true } : p));
  }

  useEffect(() => {
    async function loadCarpool() { try { setCarpoolOffers(await getCarpoolOffers(id)); } catch {} }
    async function loadTraining() { try { setTrainingPack(await getTrainingPack(id)); } catch {} }
    if (tab === 'carpool') loadCarpool();
    if (tab === 'training') loadTraining();
  }, [tab, id]);

  if (loading) return <Shell><PageHeader title="Chargement..." /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card></div></Shell>;
  if (!event) return <Shell><PageHeader title="Introuvable" /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Evenement introuvable.</p></Card></div></Shell>;

  const tabs = [
    { key: 'details', label: 'Details' },
    { key: 'wall', label: `Mur (${wallPosts.length})` },
    { key: 'carpool', label: 'Covoiturage' },
    { key: 'training', label: 'Training Pack' },
  ];

  return (
    <Shell>
      <PageHeader title={event.title} subtitle={event.activityType} />
      <div className="border-b border-kt-border px-8 flex gap-1">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key as typeof tab)}
            className={`px-5 py-3 font-kt-mono text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${tab === t.key ? 'border-kt-primary text-kt-primary' : 'border-transparent text-kt-on-surface-variant hover:text-kt-on-surface'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-8">
        {tab === 'details' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <h3 className="font-kt-display text-lg font-bold text-white">Description</h3>
                <p className="mt-3 font-kt-body text-sm text-kt-on-surface-variant leading-relaxed">{event.description}</p>
              </Card>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Date</p><p className="mt-2 font-kt-display text-sm font-bold text-white">{new Date(event.startAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p></Card>
                <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Horaire</p><p className="mt-2 font-kt-display text-sm font-bold text-white">{new Date(event.startAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} &rarr; {new Date(event.endAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p></Card>
                <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Lieu</p><p className="mt-2 font-kt-display text-sm font-bold text-white">{event.address}</p></Card>
              </div>
            </div>
            <div className="space-y-6">
              <Card>
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Niveau</p><Badge variant="info">{event.level}</Badge></div>
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Categorie</p><Badge>{event.category}</Badge></div>
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Capacite</p><p className="font-kt-display text-xl font-bold text-white">{event.currentRegistrations}/{event.capacity}</p></div>
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Prix</p><p className="font-kt-display text-xl font-bold text-kt-primary">{event.price > 0 ? `${event.price}€` : 'Gratuit'}</p></div>
                </div>
              </Card>
              {reg ? (
                <Card className="border-kt-primary/30 bg-kt-primary/5">
                  <p className="font-kt-display text-sm font-bold text-kt-primary">Inscrit !</p>
                  <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">Statut: {reg.status}</p>
                  {reg.bibNumber && <p className="font-kt-mono text-xs text-kt-tertiary">Dossard: {reg.bibNumber}</p>}
                  <Button variant="ghost" className="mt-4" onClick={handleCancelReg}>Se desinscrire</Button>
                </Card>
              ) : event.status === 'PUBLISHED' ? (
                <Button className="w-full" onClick={handleRegister}>S&apos;inscrire</Button>
              ) : null}
            </div>
          </div>
        )}

        {tab === 'wall' && (
          <div className="space-y-6 max-w-2xl">
            <Card>
              <textarea value={wallText} onChange={e => setWallText(e.target.value)} placeholder="Partage un message avec les participants..." rows={3}
                className="w-full resize-none rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-3 font-kt-body text-sm text-kt-on-surface placeholder:text-kt-on-surface-variant focus:border-kt-primary focus:outline-none" />
              <Button onClick={handleWallPost} disabled={!wallText.trim()} className="mt-3">Publier</Button>
            </Card>
            <div className="space-y-4">
              {wallPosts.map(p => (
                <Card key={p.id}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-kt-primary/20">
                      <span className="font-kt-mono text-xs font-bold text-kt-primary">{p.author.firstName?.[0] ?? '?'}</span>
                    </div>
                    <div>
                      <p className="font-kt-body text-sm font-semibold text-white">{p.author.firstName ?? ''} {p.author.lastName ?? ''}</p>
                      <p className="font-kt-mono text-xs text-kt-on-surface-variant">{new Date(p.createdAt).toLocaleString('fr-FR')}</p>
                    </div>
                  </div>
                  <p className="font-kt-body text-sm text-kt-on-surface">{p.content}</p>
                  <div className="mt-3 flex items-center gap-4">
                    <button onClick={() => handleLike(p.id)} className={`flex items-center gap-1 font-kt-mono text-xs transition-colors ${p.liked ? 'text-kt-primary' : 'text-kt-on-surface-variant hover:text-kt-primary'}`}>
                      {p.liked ? '❤️' : '🤍'} {p.likeCount}
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === 'carpool' && (
          <div className="max-w-2xl space-y-4">
            {carpoolOffers.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucune offre de covoiturage.</p></Card>
            : carpoolOffers.map(o => (
              <Card key={o.id}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-kt-display text-sm font-bold text-white">{o.departureCity}</p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">{new Date(o.departureAt).toLocaleString('fr-FR')}</p>
                    <p className="font-kt-mono text-xs text-kt-primary">{o.seatsTaken}/{o.seats} places</p>
                  </div>
                  <Button variant="secondary">Contacter</Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {tab === 'training' && (
          <div className="max-w-2xl space-y-4">
            {!trainingPack ? <Card>
              <p className="font-kt-display text-sm font-bold text-white">Training Pack disponible</p>
              <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant">Un programme d&apos;entrainement multi-sessions pour cet evenement.</p>
              <Button className="mt-4" onClick={async () => { await subscribeTrainingPack(id); setTrainingPack(await getTrainingPack(id)); }}>Souscrire</Button>
            </Card>
            : <>
              <Card>
                <p className="font-kt-display text-lg font-bold text-white">{trainingPack.title ?? 'Training Pack'}</p>
                <div className="mt-2 h-2 w-full rounded-full bg-kt-surface-highest">
                  <div className="h-2 rounded-full bg-kt-primary" style={{ width: `${(trainingPack.sessionsCompleted / trainingPack.sessionsTotal) * 100}%` }} />
                </div>
                <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{trainingPack.sessionsCompleted}/{trainingPack.sessionsTotal} seances</p>
              </Card>
              <div className="space-y-2">
                {trainingPack.sessions.map(s => (
                  <Card key={s.id} padding="sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-kt-body text-sm font-semibold text-white">{s.title}</p>
                        <p className="font-kt-mono text-xs text-kt-on-surface-variant">{new Date(s.scheduledAt).toLocaleDateString('fr-FR')}</p>
                      </div>
                      {s.completed ? <Badge variant="success">Complete</Badge>
                      : <Button variant="secondary" onClick={async () => { await completeTrainingSession(id, s.id); setTrainingPack(await getTrainingPack(id)); }}>Marquer</Button>}
                    </div>
                  </Card>
                ))}
              </div>
            </>}
          </div>
        )}
      </div>
    </Shell>
  );
}
