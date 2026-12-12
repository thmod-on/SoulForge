import type { FeatureDefinition } from "./types";

export function isRestRecoveryValid(value: unknown): value is NonNullable<FeatureDefinition["restRecovery"]> {
  if (!value || typeof value !== "object" || !("resourceId" in value) || !("amount" in value)) return false;
  return value.resourceId === "hp" && typeof value.amount === "number" && Number.isSafeInteger(value.amount) && value.amount > 0;
}
