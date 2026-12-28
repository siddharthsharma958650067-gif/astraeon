import { AnimatePresence, motion } from 'framer-motion';

interface LoadingOverlayProps {
  visible: boolean;
}

export function LoadingOverlay({ visible }: LoadingOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="loading-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="loading-astrolabe" aria-hidden="true">
            <div className="ring ring-outer" />
            <div className="ring ring-mid" />
            <div className="ring ring-inner" />
            <div className="core-spark" />
          </div>
          <p className="loading-brand">ASTRAEON</p>
          <p className="loading-caption">Aligning the celestial sphere…</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
