"use client";

import { useEffect, useMemo, useState } from "react";

type Role = "employee" | "company" | "gym";
type EmployeeView = "home" | "explore" | "wallet" | "watch";
type CompanyView = "overview" | "people" | "funding";
type GymView = "overview" | "slots" | "visits" | "payments";

const accounts = {
  employee: {
    label: "Employé",
    email: "employee@pulsepass.app",
    password: "Employee123",
  },
  company: {
    label: "Entreprise",
    email: "company@pulsepass.app",
    password: "Company123",
  },
  gym: {
    label: "Salle",
    email: "gym@pulsepass.app",
    password: "Gym123",
  },
} as const;

const gyms = [
  {
    id: "fitness-park-racine",
    name: "Fitness Park Racine",
    district: "Racine",
    activity: "Musculation",
    price: 55,
    distance: 1.8,
    x: 31,
    y: 34,
  },
  {
    id: "medina-gym",
    name: "Medina Gym",
    district: "Ancienne Médina",
    activity: "Boxing",
    price: 40,
    distance: 3.1,
    x: 58,
    y: 25,
  },
  {
    id: "unique-californie",
    name: "Unique Fitness Club",
    district: "Californie",
    activity: "Pilates",
    price: 65,
    distance: 6.4,
    x: 72,
    y: 68,
  },
  {
    id: "smart-fit-sela",
    name: "Smart Fit Sela Park",
    district: "Sidi Maârouf",
    activity: "Cycling",
    price: 50,
    distance: 8.2,
    x: 48,
    y: 79,
  },
];

const initialSlots = [
  { id: 1, activity: "RPM", time: "Aujourd’hui · 18:30", capacity: 8, booked: 5 },
  { id: 2, activity: "Musculation", time: "Demain · 07:30", capacity: 12, booked: 7 },
  { id: 3, activity: "Boxing", time: "Demain · 19:00", capacity: 6, booked: 4 },
];

function formatMad(value: number) {
  return new Intl.NumberFormat("fr-MA").format(value) + " MAD";
}

export function PulsePassDemo() {
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState(accounts.employee.email);
  const [password, setPassword] = useState(accounts.employee.password);
  const [error, setError] = useState("");
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);

  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => undefined);
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);

  function chooseAccount(nextRole: Role) {
    setEmail(accounts[nextRole].email);
    setPassword(accounts[nextRole].password);
    setError("");
  }

  function login(event: React.FormEvent) {
    event.preventDefault();
    const match = (Object.keys(accounts) as Role[]).find(
      (key) =>
        accounts[key].email === email.trim().toLowerCase() &&
        accounts[key].password === password,
    );
    if (!match) {
      setError("Utilisez l’un des comptes de démonstration proposés.");
      return;
    }
    setRole(match);
  }

  async function install() {
    if (!installPrompt) return;
    const prompt = installPrompt as Event & { prompt: () => Promise<void> };
    await prompt.prompt();
    setInstallPrompt(null);
  }

  if (!role) {
    return (
      <main className="login-shell">
        <section className="login-visual">
          <div className="brand">
            <span className="brand-pulse">P</span>
            <span>PulsePass</span>
          </div>
          <div className="visual-copy">
            <p className="eyebrow">LE FITNESS CORPORATE, AUTREMENT</p>
            <h1>Casablanca devient votre terrain de mouvement.</h1>
            <p>
              Des créneaux disponibles, des salles partenaires et un portefeuille
              partagé entre l’entreprise et l’employé.
            </p>
          </div>
        </section>
        <section className="login-panel">
          <div className="mobile-brand">
            <span className="brand-pulse">P</span>
            <strong>PulsePass</strong>
          </div>
          <p className="eyebrow">DÉMONSTRATION INTERACTIVE</p>
          <h2>Choisissez votre perspective</h2>
          <p className="muted">
            Les données sont locales et fictives. Aucun paiement réel ne sera
            déclenché.
          </p>
          <div className="account-picker">
            {(Object.keys(accounts) as Role[]).map((key) => (
              <button
                type="button"
                key={key}
                className={email === accounts[key].email ? "selected" : ""}
                onClick={() => chooseAccount(key)}
              >
                <span>{key === "employee" ? "◎" : key === "company" ? "▦" : "⌂"}</span>
                {accounts[key].label}
              </button>
            ))}
          </div>
          <form onSubmit={login}>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
              />
            </label>
            <label>
              Mot de passe
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button" type="submit">
              OUVRIR LA DÉMONSTRATION
            </button>
          </form>
          {installPrompt && (
            <button className="text-button" type="button" onClick={install}>
              Installer sur cet appareil
            </button>
          )}
        </section>
      </main>
    );
  }

  return (
    <div className={`app role-${role}`}>
      <header className="topbar">
        <div className="brand compact">
          <span className="brand-pulse">P</span>
          <span>PulsePass</span>
        </div>
        <div className="topbar-actions">
          <span className="demo-badge">MODE DÉMO</span>
          <button className="avatar" onClick={() => setRole(null)} title="Déconnexion">
            {role === "employee" ? "AM" : role === "company" ? "AC" : "GF"}
          </button>
        </div>
      </header>
      {role === "employee" && <EmployeePortal />}
      {role === "company" && <CompanyPortal />}
      {role === "gym" && <GymPortal />}
    </div>
  );
}

function EmployeePortal() {
  const [view, setView] = useState<EmployeeView>("home");
  const [selectedGym, setSelectedGym] = useState<(typeof gyms)[number] | null>(null);
  const [credits, setCredits] = useState(285);
  const [activity, setActivity] = useState("Toutes");

  const visibleGyms = useMemo(
    () => gyms.filter((gym) => activity === "Toutes" || gym.activity === activity),
    [activity],
  );

  return (
    <>
      <div className="portal-content">
        {view === "home" && (
          <>
            <section className="hero hero-employee">
              <div>
                <p className="eyebrow">BONJOUR AMINA</p>
                <h1>Votre prochaine séance est à portée de main.</h1>
                <button className="primary-button small" onClick={() => setView("explore")}>
                  TROUVER UNE SALLE
                </button>
              </div>
            </section>
            <section className="metric-grid employee-metrics">
              <Metric label="Crédits disponibles" value={`${credits}`} note="sur 400 ce mois" />
              <Metric label="Séances" value="7" note="+2 vs mois dernier" />
              <Metric label="Activité" value="4h 35" note="Apple Watch synchronisée" />
            </section>
            <section className="section">
              <SectionTitle title="À proximité" action="Voir la carte" onAction={() => setView("explore")} />
              <div className="gym-row">
                {gyms.slice(0, 3).map((gym) => (
                  <GymCard key={gym.id} gym={gym} onOpen={() => setSelectedGym(gym)} />
                ))}
              </div>
            </section>
          </>
        )}

        {view === "explore" && (
          <section className="section explore-section">
            <div className="explore-heading">
              <div>
                <p className="eyebrow">CATALOGUE PULSEPASS</p>
                <h1>Trouver une salle</h1>
              </div>
              <label className="select-filter">
                Activité
                <select value={activity} onChange={(event) => setActivity(event.target.value)}>
                  {["Toutes", "Musculation", "Boxing", "Pilates", "Cycling"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="map-layout">
              <div className="demo-map" aria-label="Carte simplifiée de Casablanca">
                <div className="coast" />
                <span className="map-label casa">CASABLANCA</span>
                <span className="map-label ocean">ATLANTIQUE</span>
                <span className="road road-one" />
                <span className="road road-two" />
                <span className="employee-dot" title="Votre position" />
                {visibleGyms.map((gym) => (
                  <button
                    key={gym.id}
                    className="map-marker"
                    style={{ left: `${gym.x}%`, top: `${gym.y}%` }}
                    onClick={() => setSelectedGym(gym)}
                    title={gym.name}
                  >
                    {gym.price}
                  </button>
                ))}
              </div>
              <div className="map-list">
                {visibleGyms.map((gym) => (
                  <GymCard key={gym.id} gym={gym} onOpen={() => setSelectedGym(gym)} compact />
                ))}
              </div>
            </div>
          </section>
        )}

        {view === "wallet" && (
          <section className="section narrow">
            <p className="eyebrow">MON PORTEFEUILLE</p>
            <h1>{credits} crédits</h1>
            <div className="wallet-visual">
              <div>
                <span>Solde PulsePass</span>
                <strong>{credits} MAD</strong>
              </div>
              <span className="brand-pulse">P</span>
            </div>
            <h3>Recharger</h3>
            <div className="topup-grid">
              {[50, 100, 150].map((value) => (
                <button
                  key={value}
                  onClick={() => setCredits((current) => Math.min(400, current + value))}
                >
                  <strong>+{value}</strong>
                  <span>{formatMad(value)}</span>
                </button>
              ))}
            </div>
            <p className="safe-note">Démonstration : aucun paiement réel n’est effectué.</p>
          </section>
        )}

        {view === "watch" && (
          <section className="section narrow">
            <p className="eyebrow">APPLE WATCH</p>
            <h1>Votre mois en mouvement</h1>
            <div className="rings">
              <div className="ring ring-one"><div className="ring ring-two"><div className="ring ring-three" /></div></div>
              <div><strong>7 séances</strong><span>Objectif mensuel : 10</span></div>
            </div>
            <div className="metric-grid">
              <Metric label="Minutes actives" value="275" note="+18% ce mois" />
              <Metric label="Calories" value="2 840" note="séances PulsePass" />
            </div>
          </section>
        )}
      </div>
      <BottomNav
        value={view}
        onChange={(value) => setView(value as EmployeeView)}
        items={[
          ["home", "⌂", "Accueil"],
          ["explore", "⌖", "Salles"],
          ["wallet", "◫", "Crédits"],
          ["watch", "◉", "Watch"],
        ]}
      />
      {selectedGym && (
        <GymModal gym={selectedGym} onClose={() => setSelectedGym(null)} credits={credits} />
      )}
    </>
  );
}

function CompanyPortal() {
  const [view, setView] = useState<CompanyView>("overview");
  const [invited, setInvited] = useState(false);
  return (
    <>
      <div className="portal-content">
        {view === "overview" && (
          <>
            <section className="hero hero-company">
              <div>
                <p className="eyebrow">ATLAS CONSULTING</p>
                <h1>Un bénéfice simple, une équipe plus active.</h1>
              </div>
            </section>
            <section className="metric-grid">
              <Metric label="Employés actifs" value="42" note="sur invitation uniquement" />
              <Metric label="Usage ce mois" value="128" note="séances réalisées" />
              <Metric label="Cofinancement" value="9 840" note="MAD engagés" />
              <Metric label="Budget restant" value="6 160" note="MAD ce mois" />
            </section>
            <section className="section split">
              <div className="panel">
                <SectionTitle title="Adoption mensuelle" />
                <div className="bar-chart">
                  {[34, 46, 52, 67, 74, 82].map((height, index) => (
                    <div key={index}><span style={{ height: `${height}%` }} /><small>{["F", "M", "A", "M", "J", "J"][index]}</small></div>
                  ))}
                </div>
              </div>
              <div className="panel">
                <SectionTitle title="Derniers mouvements" />
                <ActivityLine title="12 recharges cofinancées" detail="Aujourd’hui" value="-1 200 MAD" />
                <ActivityLine title="28 séances consommées" detail="Cette semaine" value="Actif" />
                <ActivityLine title="Seuil mensuel" detail="62% utilisé" value="16 000 MAD" />
              </div>
            </section>
          </>
        )}
        {view === "people" && (
          <section className="section">
            <div className="explore-heading">
              <div><p className="eyebrow">ACCÈS PAR INVITATION</p><h1>Collaborateurs</h1></div>
              <button className="primary-button small" onClick={() => setInvited(true)}>
                {invited ? "INVITATION ENVOYÉE" : "INVITER UN EMPLOYÉ"}
              </button>
            </div>
            <div className="table-card">
              {[
                ["Amina Mansouri", "amina@atlas.ma", "Actif", "7 séances"],
                ["Youssef Berrada", "youssef@atlas.ma", "Actif", "4 séances"],
                ["Sara El Amrani", "sara@atlas.ma", "Invité", "—"],
                ["Mehdi Alaoui", "mehdi@atlas.ma", "Actif", "5 séances"],
              ].map((row) => (
                <div className="table-row" key={row[1]}>
                  <div><strong>{row[0]}</strong><span>{row[1]}</span></div>
                  <span className={`status ${row[2] === "Actif" ? "good" : ""}`}>{row[2]}</span>
                  <span>{row[3]}</span>
                </div>
              ))}
            </div>
            <p className="safe-note">Aucun transfert massif de données RH : chaque employé s’inscrit depuis son invitation personnelle.</p>
          </section>
        )}
        {view === "funding" && (
          <section className="section narrow">
            <p className="eyebrow">COFINANCEMENT FLEXIBLE</p>
            <h1>Piloter le budget, sans politique complexe</h1>
            <div className="fund-card">
              <span>Budget disponible</span><strong>6 160 MAD</strong>
              <div className="progress"><span style={{ width: "62%" }} /></div>
              <small>9 840 MAD consommés sur 16 000 MAD</small>
            </div>
            <div className="panel">
              <ActivityLine title="Plafond mensuel par employé" detail="Protection anti-fraude" value="400 MAD" />
              <ActivityLine title="Part entreprise" detail="Décidée à chaque recharge" value="Flexible" />
              <ActivityLine title="Prochaine clôture" detail="Rapprochement automatique" value="31 juillet" />
            </div>
          </section>
        )}
      </div>
      <BottomNav
        value={view}
        onChange={(value) => setView(value as CompanyView)}
        items={[
          ["overview", "▦", "Pilotage"],
          ["people", "◎", "Employés"],
          ["funding", "◫", "Budget"],
        ]}
      />
    </>
  );
}

function GymPortal() {
  const [view, setView] = useState<GymView>("overview");
  const [slots, setSlots] = useState(initialSlots);
  const [toast, setToast] = useState("");

  function addSlot() {
    setSlots((current) => [
      ...current,
      { id: Date.now(), activity: "Open Gym", time: "Samedi · 11:00", capacity: 10, booked: 0 },
    ]);
    setToast("Nouveau créneau ouvert.");
  }

  function cancelSlot(id: number) {
    setSlots((current) => current.filter((slot) => slot.id !== id));
    setToast("Créneau annulé.");
  }

  return (
    <>
      <div className="portal-content">
        {toast && <button className="toast" onClick={() => setToast("")}>{toast}</button>}
        {view === "overview" && (
          <>
            <section className="hero hero-gym">
              <div>
                <p className="eyebrow">FITNESS PARK RACINE</p>
                <h1>Valorisez vos places disponibles.</h1>
                <button className="primary-button small" onClick={() => setView("slots")}>GÉRER MES CRÉNEAUX</button>
              </div>
            </section>
            <section className="metric-grid">
              <Metric label="Visites ce mois" value="86" note="+14% vs juin" />
              <Metric label="Créneaux ouverts" value={`${slots.length}`} note="votre salle uniquement" />
              <Metric label="Reçu" value="3 420" note="MAD ce mois" />
              <Metric label="À recevoir" value="1 180" note="visites récentes" />
            </section>
            <section className="section split">
              <div className="panel"><SectionTitle title="Prochains créneaux" />
                {slots.slice(0, 3).map((slot) => <SlotLine key={slot.id} slot={slot} />)}
              </div>
              <div className="panel"><SectionTitle title="Derniers check-ins" />
                <ActivityLine title="Amina Mansouri" detail="RPM · Aujourd’hui 18:31" value="Validé" />
                <ActivityLine title="Mehdi Alaoui" detail="Musculation · 17:42" value="Validé" />
                <ActivityLine title="Salma Idrissi" detail="Boxing · Hier 19:02" value="Validé" />
              </div>
            </section>
          </>
        )}
        {view === "slots" && (
          <section className="section">
            <div className="explore-heading">
              <div><p className="eyebrow">CAPACITÉ DISPONIBLE</p><h1>Mes créneaux</h1></div>
              <button className="primary-button small" onClick={addSlot}>+ OUVRIR UN CRÉNEAU</button>
            </div>
            <div className="slot-grid">
              {slots.map((slot) => (
                <div className="slot-card" key={slot.id}>
                  <div><span>{slot.activity}</span><strong>{slot.time}</strong></div>
                  <div className="capacity">{slot.booked}/{slot.capacity} réservés</div>
                  <button onClick={() => cancelSlot(slot.id)}>Annuler</button>
                </div>
              ))}
            </div>
          </section>
        )}
        {view === "visits" && (
          <section className="section">
            <p className="eyebrow">VOTRE SALLE UNIQUEMENT</p><h1>Check-ins</h1>
            <div className="table-card">
              {[
                ["Amina Mansouri", "Aujourd’hui · 18:31", "RPM", "55 crédits"],
                ["Mehdi Alaoui", "Aujourd’hui · 17:42", "Musculation", "50 crédits"],
                ["Salma Idrissi", "Hier · 19:02", "Boxing", "60 crédits"],
                ["Youssef Berrada", "Hier · 07:36", "Open Gym", "45 crédits"],
              ].map((row) => (
                <div className="table-row" key={row[0] + row[1]}>
                  <div><strong>{row[0]}</strong><span>{row[1]}</span></div>
                  <span>{row[2]}</span><span>{row[3]}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        {view === "payments" && (
          <section className="section narrow">
            <p className="eyebrow">RÈGLEMENTS PULSEPASS</p><h1>Paiements</h1>
            <div className="payment-summary"><div><span>Déjà reçu</span><strong>3 420 MAD</strong></div><div><span>À recevoir</span><strong>1 180 MAD</strong></div></div>
            <div className="panel">
              <ActivityLine title="Virement juillet #1" detail="18 juillet · 48 visites" value="+2 240 MAD" />
              <ActivityLine title="Virement juin #2" detail="2 juillet · 26 visites" value="+1 180 MAD" />
              <ActivityLine title="Prochain règlement" detail="32 visites éligibles" value="1 180 MAD" />
            </div>
          </section>
        )}
      </div>
      <BottomNav
        value={view}
        onChange={(value) => setView(value as GymView)}
        items={[
          ["overview", "▦", "Aperçu"],
          ["slots", "◷", "Créneaux"],
          ["visits", "✓", "Check-ins"],
          ["payments", "◫", "Paiements"],
        ]}
      />
    </>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <article className="metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <div className="section-title"><h2>{title}</h2>{action && <button onClick={onAction}>{action}</button>}</div>;
}

function GymCard({ gym, onOpen, compact = false }: { gym: (typeof gyms)[number]; onOpen: () => void; compact?: boolean }) {
  return (
    <button className={`gym-card ${compact ? "compact-card" : ""}`} onClick={onOpen}>
      <span className="gym-photo">{gym.activity.slice(0, 1)}</span>
      <span className="gym-copy"><strong>{gym.name}</strong><small>{gym.district} · {gym.distance} km</small><em>Dès {gym.price} crédits</em></span>
      <span>›</span>
    </button>
  );
}

function GymModal({ gym, onClose, credits }: { gym: (typeof gyms)[number]; onClose: () => void; credits: number }) {
  const [booked, setBooked] = useState(false);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="gym-modal" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-photo"><span>{gym.activity}</span></div>
        <p className="eyebrow">{gym.district} · {gym.distance} KM</p><h2>{gym.name}</h2>
        <p className="muted">Créneaux PulsePass disponibles selon la capacité ouverte par la salle.</p>
        <div className="booking-option"><div><strong>Aujourd’hui · 18:30</strong><span>{gym.activity} · 3 places</span></div><strong>{gym.price} cr.</strong></div>
        <button className="primary-button" disabled={booked || credits < gym.price} onClick={() => setBooked(true)}>
          {booked ? "RÉSERVATION CONFIRMÉE" : `RÉSERVER · ${gym.price} CRÉDITS`}
        </button>
      </div>
    </div>
  );
}

function BottomNav({ value, onChange, items }: { value: string; onChange: (value: string) => void; items: string[][] }) {
  return (
    <nav className="bottom-nav">
      {items.map(([key, icon, label]) => (
        <button key={key} className={value === key ? "active" : ""} onClick={() => onChange(key)}>
          <span>{icon}</span><small>{label}</small>
        </button>
      ))}
    </nav>
  );
}

function ActivityLine({ title, detail, value }: { title: string; detail: string; value: string }) {
  return <div className="activity-line"><div><strong>{title}</strong><span>{detail}</span></div><em>{value}</em></div>;
}

function SlotLine({ slot }: { slot: (typeof initialSlots)[number] }) {
  return <div className="activity-line"><div><strong>{slot.activity}</strong><span>{slot.time}</span></div><em>{slot.booked}/{slot.capacity}</em></div>;
}
