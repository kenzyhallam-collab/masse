import type { AIProvider } from './types';

/**
 * Module IA — DÉSACTIVÉ par défaut (l'appli reste 100 % gratuite).
 *
 * Plan pour plus tard (voir README.md dans ce dossier) :
 * - un petit serveur « proxy » (ex. Cloudflare Workers) garde la clé API Claude côté serveur ;
 * - l'appli envoie la photo au proxy, qui interroge Claude et renvoie la réponse ;
 * - la clé API ne doit JAMAIS être mise dans le code de l'appli (elle serait visible par tous).
 */
const disabled: AIProvider = {
  id: 'off',
  label: 'Désactivé',
  enabled: false,
  recognizeMachine: async () => [],
  recognizeFoods: async () => [],
  suggestMeals: async () => [],
};

export function getAI(): AIProvider {
  return disabled;
}

export const AI_STATUS = { label: disabled.label, enabled: disabled.enabled };
export type { AIProvider } from './types';
