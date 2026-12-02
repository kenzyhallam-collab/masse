import { useEffect, useState } from 'preact/hooks';
import { saveProfile, useProfile } from '../../db/profile';
import type { Profile } from '../../db/types';
import { navigate } from '../../core/router';
import { BodySection, FoodSection, KitchenSection, TargetsCard } from '../settings/ProfileSections';
import { InstallHelp } from '../home/InstallHelp';

const STEPS = ['Bienvenue', 'Profil', 'Alimentation', 'Cuisine', "C'est prêt"];

export function Onboarding() {
  const stored = useProfile();
  const [p, setP] = useState<Profile | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (stored && !p) setP(stored);
  }, [stored]);
  useEffect(() => window.scrollTo(0, 0), [step]);

  if (!p) return <div class="splash">Masse</div>;
  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch });
  const last = step === STEPS.length - 1;

  const next = async () => {
    if (!last) {
      setStep(step + 1);
      return;
    }
    await saveProfile({ ...p, onboarded: true });
    navigate('/', { replace: true });
  };

  return (
    <div class="onboarding">
      <div class="ob-top">
        <div class="dots" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} class={i <= step ? 'on' : ''} />
          ))}
        </div>
        <div class="muted small">
          Étape {step + 1} / {STEPS.length} · {STEPS[step]}
        </div>
      </div>

      <div class="content">
        {step === 0 && (
          <section class="card stack ob-hello">
            <div class="ob-logo">💪</div>
            <h1>Bienvenue dans Masse</h1>
            <p>
              Ton appli pour la prise de masse du <b>13 décembre au 31 janvier</b> : séances de muscu, repas en batch
              cooking, poids.
            </p>
            <ul class="ticks">
              <li>Tout reste sur ton téléphone : pas de compte, pas d'abonnement.</li>
              <li>Ça marche même sans réseau à la salle.</li>
              <li>Pense à exporter une sauvegarde de temps en temps (Réglages).</li>
            </ul>
            <p class="muted small">On vérifie ton profil en 3 étapes rapides. Tout reste modifiable ensuite.</p>
          </section>
        )}
        {step === 1 && (
          <>
            <BodySection p={p} set={set} />
            <TargetsCard p={p} />
          </>
        )}
        {step === 2 && <FoodSection p={p} set={set} />}
        {step === 3 && <KitchenSection p={p} set={set} />}
        {step === 4 && (
          <>
            <TargetsCard p={p} />
            <InstallHelp />
          </>
        )}
      </div>

      <div class="ob-actions">
        {step > 0 && (
          <button type="button" class="btn" onClick={() => setStep(step - 1)}>
            Retour
          </button>
        )}
        <button type="button" class="btn btn-primary grow" onClick={next}>
          {last ? "C'est parti 💪" : 'Suivant'}
        </button>
      </div>
    </div>
  );
}
