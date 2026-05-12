import { motion } from 'framer-motion';

const COLOR_MAP = {
  cyan:    { accent: '#38bdf8', bg: 'rgba(56,189,248,0.1)',   border: 'rgba(56,189,248,0.25)',  shadow: 'rgba(56,189,248,0.2)'   },
  emerald: { accent: '#34d399', bg: 'rgba(52,211,153,0.1)',   border: 'rgba(52,211,153,0.25)',  shadow: 'rgba(52,211,153,0.2)'   },
  amber:   { accent: '#fbbf24', bg: 'rgba(251,191,36,0.1)',   border: 'rgba(251,191,36,0.25)',  shadow: 'rgba(251,191,36,0.18)'  },
  rose:    { accent: '#f87171', bg: 'rgba(248,113,113,0.1)',  border: 'rgba(248,113,113,0.25)', shadow: 'rgba(248,113,113,0.18)' },
  violet:  { accent: '#a78bfa', bg: 'rgba(167,139,250,0.1)',  border: 'rgba(167,139,250,0.25)', shadow: 'rgba(167,139,250,0.18)' },
};

export default function StatCard({ label, value, icon: Icon, color = 'cyan', delay = 0 }) {
  const c = COLOR_MAP[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0,  scale: 1 }}
      transition={{ duration: 0.45, delay, type: 'spring', stiffness: 280, damping: 22 }}
      whileHover={{ scale: 1.04, y: -3, transition: { duration: 0.18 } }}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '16px',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        background: `linear-gradient(145deg, ${c.bg} 0%, rgba(13,19,36,0.7) 100%)`,
        border: `1px solid ${c.border}`,
        boxShadow: `0 8px 32px rgba(0,0,0,0.45), 0 0 30px -10px ${c.shadow}, inset 0 1px 0 rgba(255,255,255,0.05)`,
        cursor: 'default',
      }}
    >
      {/* Corner glow orb */}
      <span
        style={{
          position: 'absolute', top: '-20px', right: '-20px',
          width: '70px', height: '70px', borderRadius: '50%',
          background: c.accent,
          filter: 'blur(28px)',
          opacity: 0.2,
          pointerEvents: 'none',
        }}
      />
      {/* Bottom gradient fade */}
      <span
        style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: '40%',
          background: 'linear-gradient(0deg, rgba(8,11,18,0.4) 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          fontWeight: 700,
          letterSpacing: '0.22em',
          color: c.accent,
          textTransform: 'uppercase',
        }}>
          {label}
        </span>
        <span style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: '30px', height: '30px', borderRadius: '9px',
          background: c.bg,
          border: `1px solid ${c.border}`,
          color: c.accent,
          boxShadow: `0 0 12px ${c.shadow}`,
        }}>
          <Icon size={14} />
        </span>
      </div>

      {/* Big number */}
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: '40px',
        fontWeight: 800,
        color: c.accent,
        lineHeight: 1,
        textShadow: `0 0 20px ${c.shadow}`,
        letterSpacing: '-0.02em',
      }}>
        {String(value).padStart(2, '0')}
      </span>
    </motion.div>
  );
}
