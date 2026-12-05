import type { Transition } from "framer-motion";

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export const SPRING_TACTILE: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 32,
};

export const SPRING_CARD: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 28,
};

export const STATE_TRANSITION: Transition = {
  duration: 0.22,
  ease: EASE_OUT_EXPO,
};
