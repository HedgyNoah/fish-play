export interface PirateBarrelState {
  slotCount: number;
  trapSlot: number;
  stabbedSlots: number[];
  popped: boolean;
  poppedSlot: number | null;
}

export function createPirateBarrel(
  slotCount = 12,
  rng: () => number = Math.random
): PirateBarrelState {
  const safeCount = Math.max(6, Math.min(24, slotCount));
  return {
    slotCount: safeCount,
    trapSlot: Math.floor(rng() * safeCount),
    stabbedSlots: [],
    popped: false,
    poppedSlot: null,
  };
}

export function stabPirateSlot(
  state: PirateBarrelState,
  slotIndex: number
): PirateBarrelState {
  if (
    state.popped ||
    slotIndex < 0 ||
    slotIndex >= state.slotCount ||
    state.stabbedSlots.includes(slotIndex)
  ) {
    return state;
  }

  const nextStabbed = [...state.stabbedSlots, slotIndex];
  const hitTrap = slotIndex === state.trapSlot;

  return {
    ...state,
    stabbedSlots: nextStabbed,
    popped: hitTrap,
    poppedSlot: hitTrap ? slotIndex : null,
  };
}
