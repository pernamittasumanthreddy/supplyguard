import type { Variants } from 'framer-motion';

export const industrialEase = [0.22, 1, 0.36, 1] as const;

export const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: industrialEase },
  },
};

export const lineRevealVariant: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (idx: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, delay: idx * 0.12, ease: industrialEase },
  }),
};

export const staggerContainerVariant: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07 },
  },
};
