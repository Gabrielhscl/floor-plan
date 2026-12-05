import type { UnitSystem } from "@/domain/types/planner";

export const CM_PER_METER = 100;

/**
 * Converte centímetros (unidade padrão do domínio) para metros (unidade do Three.js).
 */
export function cmToMeters(cm: number): number {
  return cm / CM_PER_METER;
}

/**
 * Converte metros (Three.js) para centímetros (domínio).
 */
export function metersToCm(meters: number): number {
  return meters * CM_PER_METER;
}

/**
 * Formata uma medida armazenada em centímetros para exibição na interface.
 */
export function formatDimension(cm: number, unit: UnitSystem = "cm"): string {
  if (unit === "m") {
    return `${(cm / CM_PER_METER).toFixed(2)} m`;
  }
  return `${Math.round(cm)} cm`;
}

/**
 * Limita um valor numérico entre um mínimo e um máximo.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
