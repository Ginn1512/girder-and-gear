// Girder & Gear: every tuning number in one place. World units are pixels of a 1600 x 900 yard;
// the camera scales that yard to the window. Physics runs in fixed steps with sub-steps.

export const WORLD = { width: 1600, height: 900 };

export const PHYS = {
  step: 1 / 60,
  substeps: 4,
  iterations: 14,
  gravity: 980,
  airDamping: 0.9995,
  groundFriction: 0.55,
  tireGrip: 1.25,
  beamThickness: 5,
  fallLimit: 1150,
};

/**
 * The parts a player can build with. `cost` is per pixel of length, `breakStrain` the stretch or
 * squash (as a share of rest length) past which the part snaps, `density` the mass per pixel given
 * to each end, `maxLength` the longest piece the yard sells. The solver is a stiff Verlet one, so
 * strains stay small: a bare deck under the Mule stretches about 0.25 %, a trussed one a tenth of that.
 */
export const MATERIALS = {
  road: { label: 'Road deck', cost: 1.6, breakStrain: 0.0016, compressStrain: 0.0022, density: 0.05, maxLength: 130, stiffness: 1, solid: true, thickness: 7 },
  wood: { label: 'Timber', cost: 1.0, breakStrain: 0.006, compressStrain: 0.0065, density: 0.03, maxLength: 160, stiffness: 1, solid: true, thickness: 5 },
  steel: { label: 'Steel girder', cost: 2.8, breakStrain: 0.013, compressStrain: 0.014, density: 0.06, maxLength: 220, stiffness: 1, solid: true, thickness: 6 },
  rope: { label: 'Hemp rope', cost: 0.5, breakStrain: 0.012, compressStrain: Infinity, density: 0.008, maxLength: 320, stiffness: 1, solid: false, thickness: 2 },
  spring: { label: 'Coil spring', cost: 1.4, breakStrain: 0.9, compressStrain: 0.9, density: 0.02, maxLength: 140, stiffness: 0.06, solid: false, thickness: 4 },
  rocket: { label: 'Rocket tube', cost: 6, breakStrain: 0.03, compressStrain: 0.03, density: 0.04, maxLength: 70, stiffness: 1, solid: false, thickness: 6 },
};

export const PARTS = {
  jointMass: 0.6,
  wheel: { radius: 20, mass: 5, cost: 120, motorSpeed: 9, motorAccel: 260 },
  boulder: { radius: 19, mass: 26, cost: 90 },
  rocket: { thrust: 40000, fuel: 0.9 },
};

export const BUILD = {
  grid: 20,
  snapRadius: 14,
  anchorRadius: 16,
  undoDepth: 80,
};

export const STORAGE_KEY = 'girder-and-gear-progress-v1';
