import { motion } from 'framer-motion';

export default function GlassCard({ children, className = '', glow = null, style = {}, ...props }) {
  const glowStyles = {
    cyan:    { borderColor: 'rgba(56,189,248,0.3)',  boxShadow: '0 0 0 1px rgba(56,189,248,0.06), 0 8px 28px rgba(0,0,0,0.5), 0 0 32px -8px rgba(56,189,248,0.22)' },
    emerald: { borderColor: 'rgba(52,211,153,0.3)',  boxShadow: '0 0 0 1px rgba(52,211,153,0.06), 0 8px 28px rgba(0,0,0,0.5), 0 0 32px -8px rgba(52,211,153,0.18)' },
    amber:   { borderColor: 'rgba(251,191,36,0.3)',  boxShadow: '0 0 0 1px rgba(251,191,36,0.06), 0 8px 28px rgba(0,0,0,0.5), 0 0 32px -8px rgba(251,191,36,0.18)' },
    rose:    { borderColor: 'rgba(248,113,113,0.3)', boxShadow: '0 0 0 1px rgba(248,113,113,0.06),0 8px 28px rgba(0,0,0,0.5), 0 0 32px -8px rgba(248,113,113,0.18)' },
    violet:  { borderColor: 'rgba(167,139,250,0.3)', boxShadow: '0 0 0 1px rgba(167,139,250,0.06),0 8px 28px rgba(0,0,0,0.5), 0 0 32px -8px rgba(167,139,250,0.18)' },
  };

  const baseStyle = {
    background: 'linear-gradient(135deg, rgba(19,27,46,0.96) 0%, rgba(13,19,36,0.92) 100%)',
    borderColor: 'rgba(56,189,248,0.1)',
    boxShadow: '0 8px 28px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)',
    // ↓ 8px is enough for glass look, 20px was the lag culprit
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: '1px solid',
  };

  return (
    <motion.div
      className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{ ...baseStyle, ...(glow ? glowStyles[glow] : {}), ...style }}
      {...props}
    >
      {/* Inner top highlight line */}
      <span
        className="pointer-events-none absolute top-0 inset-x-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)' }}
      />
      {glow && (
        <span
          className="pointer-events-none absolute top-0 left-0 h-px w-20"
          style={{ background: `linear-gradient(90deg, ${glowStyles[glow].borderColor} 0%, transparent 100%)` }}
        />
      )}
      {children}
    </motion.div>
  );
}
