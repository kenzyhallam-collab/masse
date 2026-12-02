import type { ComponentChildren } from 'preact';
import { goBack } from '../core/router';
import { IconBack } from './icons';

export function Screen({
  title,
  sub,
  back,
  actions,
  children,
}: {
  title: ComponentChildren;
  sub?: ComponentChildren;
  /** chemin de repli si on ne peut pas revenir en arrière */
  back?: string;
  actions?: ComponentChildren;
  children: ComponentChildren;
}) {
  return (
    <div class="screen">
      <header class="topbar">
        {back ? (
          <button type="button" class="icon-btn back" onClick={() => goBack(back)} aria-label="Retour">
            <IconBack />
          </button>
        ) : null}
        <div class="topbar-title">
          <h1>{title}</h1>
          {sub ? <div class="topbar-sub">{sub}</div> : null}
        </div>
        {actions ? <div class="topbar-actions">{actions}</div> : null}
      </header>
      <main class="content">{children}</main>
    </div>
  );
}

export function Loading() {
  return <div class="loading">Chargement…</div>;
}

export function Stat({ value, label }: { value: ComponentChildren; label: string }) {
  return (
    <div class="stat">
      <div class="stat-v">{value}</div>
      <div class="stat-k">{label}</div>
    </div>
  );
}
