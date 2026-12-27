import { AnimatePresence, motion } from 'framer-motion';
import { ExperiencePhase } from '../types/cosmic';

interface TransitionOverlayProps {
  phase: ExperiencePhase;
  statusMessage: string;
}

export function TransitionOverlay({ phase, statusMessage }: TransitionOverlayProps) {
  const show = phase === 'traveling' || phase === 'forming';

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="transition-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65 }}
        >
          <motion.div
            key={statusMessage}
            className="transit-status-pill"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45 }}
          >
            <span className="transit-pulse-dot" />
            <span>{statusMessage || 'Navigating deep space…'}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
