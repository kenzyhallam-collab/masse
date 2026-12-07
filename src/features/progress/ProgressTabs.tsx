import { navigate } from '../../core/router';

const TABS = [
  { path: '/progres', label: '💪 Muscu' },
  { path: '/progres/poids', label: '⚖️ Poids' },
];

export function ProgressTabs({ active }: { active: string }) {
  return (
    <div class="seg" role="tablist">
      {TABS.map((t) => (
        <button
          key={t.path}
          type="button"
          role="tab"
          aria-selected={active === t.path}
          class={active === t.path ? 'on' : ''}
          onClick={() => navigate(t.path, { replace: true })}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
