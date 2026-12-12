import { estimateMeals } from "../engine/mealAnalysis";

export type NutritionResult = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  protein_goal_met: boolean;
  summary: string;
};

export type GoalType = "cut" | "gain";

export async function analyzeMeals(meals: string[], proteinTarget?: number): Promise<NutritionResult> {
  const entries = meals.map(meal => meal.trim()).filter(Boolean);
  if (!entries.length) throw new Error("Add at least one meal to estimate.");
  const result = await estimateMeals(entries);
  return { ...result, protein_goal_met: proteinTarget != null && result.protein >= proteinTarget };
}

export function getLatestWeight(dailyWeight: Record<string, number>): number {
  const sortedDates = Object.keys(dailyWeight).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
  );

  return dailyWeight[sortedDates[0]];
}

export function calculateNutritionTargets(
  weight: number,
  goalWeight: number
) {
  const isGain = goalWeight > weight;

  const maintenance = weight * 33;

  const targetCalories = isGain
    ? maintenance + 300
    : maintenance - 400;

  const protein = weight * 1.8;
  const fats = weight * 0.8;
  const carbs =
    (targetCalories - (protein * 4 + fats * 9)) / 4;

  return {
    goalType: isGain ? "gain" : "cut",
    maintenanceCalories: Math.round(maintenance),
    targetCalories: Math.round(targetCalories),
    proteinTarget: Math.round(protein),
    fatTarget: Math.round(fats),
    carbTarget: Math.round(carbs),
  };
}