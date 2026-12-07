import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useProfile } from './db/profile';
import { match, splitPath, useRoute } from './core/router';
import { toDay } from './core/dates';
import { ToastHost } from './ui/toast';
import { IconBowl, IconChart, IconDumbbell, IconHome, IconSettings } from './ui/icons';
import { Onboarding } from './features/onboarding/Onboarding';
import { HomePage } from './features/home/Home';
import { WorkoutsHome } from './features/workouts/WorkoutsHome';
import { WorkoutPage } from './features/workouts/WorkoutPage';
import { ExerciseLibraryPage, ExercisePickerPage } from './features/workouts/ExerciseList';
import { ExerciseDetailPage } from './features/workouts/ExerciseDetail';
import { ExerciseFormPage } from './features/workouts/ExerciseForm';
import { SettingsPage } from './features/settings/Settings';
import { MuscuProgressPage } from './features/progress/MuscuProgressPage';
import { WeightPage } from './features/weight/WeightPage';
import { runWeeklyCheck } from './features/weight/data';
import { TodayPage } from './features/nutrition/TodayPage';
import { BatchPage } from './features/nutrition/BatchPage';
import { SessionPage } from './features/nutrition/SessionPage';
import { ShoppingPage } from './features/nutrition/ShoppingPage';
import { RecipePage, RecipesPage } from './features/nutrition/RecipesPage';
import { PantryPage } from './features/nutrition/PantryPage';

const TABS: { path: string; label: string; icon: () => ComponentChildren; prefixes: string[] }[] = [
  { path: '/', label: 'Accueil', icon: IconHome, prefixes: [] },
  { path: '/seances', label: 'Séances', icon: IconDumbbell, prefixes: ['/seance', '/exercice'] },
  { path: '/nutrition', label: 'Repas', icon: IconBowl, prefixes: ['/nutrition', '/recette'] },
  { path: '/progres', label: 'Progrès', icon: IconChart, prefixes: ['/progres', '/poids'] },
  { path: '/reglages', label: 'Réglages', icon: IconSettings, prefixes: ['/reglages'] },
];

function TabBar({ path }: { path: string }) {
  return (
    <nav class="tabbar" aria-label="Navigation principale">
      {TABS.map((t) => {
        const on = t.path === '/' ? path === '/' : t.prefixes.some((p) => path.startsWith(p));
        return (
          <a key={t.path} href={`#${t.path}`} class={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
            <t.icon />
            <span>{t.label}</span>
          </a>
        );
      })}
    </nav>
  );
}

function route(pathname: string, q: URLSearchParams): ComponentChildren {
  let m: Record<string, string> | null;
  if (pathname === '/') return <HomePage />;
  if (pathname === '/seances') return <WorkoutsHome />;
  if ((m = match('/seance/:id/ajouter', pathname))) return <ExercisePickerPage workoutId={Number(m.id)} />;
  if ((m = match('/seance/:id', pathname))) return <WorkoutPage id={Number(m.id)} />;
  if (pathname === '/exercices') return <ExerciseLibraryPage />;
  if (pathname === '/exercice/nouveau') {
    const s = q.get('seance');
    return <ExerciseFormPage workoutId={s ? Number(s) : undefined} />;
  }
  if ((m = match('/exercice/:id/modifier', pathname))) return <ExerciseFormPage id={Number(m.id)} />;
  if ((m = match('/exercice/:id', pathname))) return <ExerciseDetailPage id={Number(m.id)} />;
  if (pathname === '/nutrition') return <TodayPage />;
  if (pathname === '/nutrition/batch') return <BatchPage day={q.get('jour') ?? undefined} />;
  if (pathname === '/nutrition/session') return <SessionPage day={q.get('jour') ?? undefined} />;
  if (pathname === '/nutrition/courses') return <ShoppingPage day={q.get('jour') ?? undefined} />;
  if (pathname === '/nutrition/recettes') return <RecipesPage />;
  if (pathname === '/nutrition/frigo') return <PantryPage />;
  if ((m = match('/recette/:id', pathname))) {
    return <RecipePage id={m.id} planDay={q.get('jour') ?? undefined} role={q.get('role') ?? undefined} />;
  }
  if (pathname === '/progres') return <MuscuProgressPage />;
  if (pathname === '/progres/poids' || pathname === '/poids') return <WeightPage />;
  if (pathname === '/reglages') return <SettingsPage focus={q.get('section') ?? undefined} />;
  return <HomePage />;
}

/** Quand l'appli revient au premier plan (souvent le lendemain sur iPhone) : on rafraîchit le jour et le bilan du lundi. */
function useResume() {
  const [day, setDay] = useState(toDay());
  useEffect(() => {
    const onVisible = () => {
      if (document.hidden) return;
      void runWeeklyCheck();
      if (toDay() !== day) setDay(toDay());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [day]);
  return day;
}

export function App() {
  const path = useRoute();
  const profile = useProfile();
  const day = useResume();
  if (!profile) return <div class="splash">Masse</div>;
  if (!profile.onboarded) {
    return (
      <>
        <Onboarding />
        <ToastHost />
      </>
    );
  }
  const [pathname, q] = splitPath(path);
  return (
    <>
      <div key={`${path}|${day}`}>{route(pathname, q)}</div>
      <TabBar path={pathname} />
      <ToastHost />
    </>
  );
}
