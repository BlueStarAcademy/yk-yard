export const TRIAL_BRANDS = [
  "yanmar",
  "hamm",
  "manitou",
  "johndeere",
  "wirtgen",
  "voegle",
  "gehl",
  "kleemann",
] as const;

export type TrialBrandId = (typeof TRIAL_BRANDS)[number];

export const TRIAL_MODEL_FILE: Record<TrialBrandId, string> = {
  yanmar: "/models/free-trial/cute-yanmar-excavator.glb?v=glb65",
  johndeere: "/models/free-trial/cute-johndeere-tractor.glb?v=glb22",
  hamm: "/models/free-trial/cute-hamm-roller.glb?v=glb27",
  manitou: "/models/free-trial/cute-manitou-telehandler.glb?v=glb23",
  voegle: "/models/free-trial/cute-voegle-paver.glb?v=glb32",
  gehl: "/models/free-trial/cute-gehl-skid.glb?v=glb34",
  wirtgen: "/models/free-trial/cute-wirtgen-planer.glb?v=glb24",
  kleemann: "/models/free-trial/cute-kleemann-crusher.glb?v=glb28",
};

export const TRIAL_YAW: Record<TrialBrandId, number> = {
  yanmar: -0.98,
  johndeere: -1.18,
  hamm: -1.12,
  manitou: -1.12,
  voegle: -1.12,
  gehl: -1.12,
  wirtgen: -1.12,
  kleemann: -0.22,
};

export const TRIAL_FIT: Record<TrialBrandId, number> = {
  yanmar: 0.92,
  johndeere: 0.9,
  hamm: 0.96,
  manitou: 0.7,
  voegle: 0.78,
  gehl: 0.94,
  wirtgen: 0.74,
  kleemann: 0.68,
};

export function isTrialBrand(brandId: string): brandId is TrialBrandId {
  return (TRIAL_BRANDS as readonly string[]).includes(brandId);
}

export function trialModelUrl(brandId: string) {
  return TRIAL_MODEL_FILE[isTrialBrand(brandId) ? brandId : "yanmar"];
}

export function trialYaw(brandId: string) {
  return TRIAL_YAW[isTrialBrand(brandId) ? brandId : "yanmar"];
}

export function trialFit(brandId: string) {
  return TRIAL_FIT[isTrialBrand(brandId) ? brandId : "yanmar"];
}
