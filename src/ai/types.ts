// Contrat du futur module IA. L'appli ne dépend que de cette interface :
// on pourra brancher Claude (ou autre chose) sans toucher au reste du code.

export interface MachineGuess {
  /** slug d'un exercice de la bibliothèque, si reconnu */
  exerciseSlug?: string;
  name: string;
  confidence: number;
}

export interface FoodGuess {
  name: string;
  confidence: number;
}

export interface MealContext {
  kcalTarget: number;
  proteinTarget: number;
  pantry: string[];
  dislikes: string[];
  allergies: string[];
  halal: true;
  budgetWeek: number;
}

export interface AIProvider {
  readonly id: string;
  readonly label: string;
  readonly enabled: boolean;
  recognizeMachine(photoDataUrl: string): Promise<MachineGuess[]>;
  recognizeFoods(photoDataUrl: string): Promise<FoodGuess[]>;
  suggestMeals(ctx: MealContext): Promise<string[]>;
}
