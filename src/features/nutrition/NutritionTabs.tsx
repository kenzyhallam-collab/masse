import { navigate } from '../../core/router';

const TABS = [
  { path: '/nutrition', label: 'Aujourd’hui' },
  { path: '/nutrition/batch', label: 'Batch' },
  { path: '/nutrition/courses', label: 'Courses' },
  { path: '/nutrition/recettes', label: 'Recettes' },
  { path: '/nutrition/frigo', label: 'Mon frigo' },
];

export function NutritionTabs({ active }: { active: string }) {
  return (
    <div class="chips scroll-x subtabs" role="tablist">
      {TABS.map((t) => (
        <button
          key={t.path}
          type="button"
          role="tab"
          aria-selected={active === t.path}
          class={`chip ${active === t.path ? 'on' : ''}`}
          onClick={() => navigate(t.path, { replace: true })}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
