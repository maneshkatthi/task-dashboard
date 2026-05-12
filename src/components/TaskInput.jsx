import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar } from 'lucide-react';

const PRIORITIES = [
  { value: 'high',   label: 'HIGH', color: '#f87171', bg: 'rgba(248,113,113,0.15)', border: 'rgba(248,113,113,0.4)' },
  { value: 'medium', label: 'MED',  color: '#fbbf24', bg: 'rgba(251,191,36,0.15)',  border: 'rgba(251,191,36,0.4)'  },
  { value: 'low',    label: 'LOW',  color: '#34d399', bg: 'rgba(52,211,153,0.15)',  border: 'rgba(52,211,153,0.4)'  },
];

export default function TaskInput({ onAdd }) {
  const [text,     setText]     = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate,  setDueDate]  = useState('');
  const [focused,  setFocused]  = useState(false);
  const inputRef = useRef(null);
  const sel = PRIORITIES.find(p => p.value === priority);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd({ text: text.trim(), priority, due_date: dueDate || null });
    setText('');
    setDueDate('');
    inputRef.current?.focus();
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Priority pills */}
      <div className="priority-row">
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.15em', flexShrink: 0 }}>
          PRIORITY
        </span>
        {PRIORITIES.map(p => (
          <motion.button
            key={p.value}
            type="button"
            id={`priority-${p.value}`}
            onClick={() => setPriority(p.value)}
            whileHover={{ scale: 1.06, y: -1 }}
            whileTap={{ scale: 0.94 }}
            style={{
              fontFamily: 'var(--font-mono)', fontSize: '10px', fontWeight: 700,
              letterSpacing: '0.12em', padding: '4px 10px', borderRadius: '8px',
              color: priority === p.value ? p.color : 'var(--text-muted)',
              background: priority === p.value ? p.bg : 'transparent',
              border: `1px solid ${priority === p.value ? p.border : 'rgba(255,255,255,0.06)'}`,
              cursor: 'pointer', transition: 'all 0.15s ease',
            }}
          >
            {p.label}
          </motion.button>
        ))}
      </div>

      {/* Input row */}
      <div
        className="input-row"
        style={{
          border: `1.5px solid ${focused ? 'rgba(56,189,248,0.55)' : 'rgba(56,189,248,0.1)'}`,
          boxShadow: focused ? '0 0 0 4px rgba(56,189,248,0.08), 0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.3)',
        }}
      >
        {/* Priority accent bar */}
        <div style={{
          width: '3px', height: '26px', borderRadius: '99px', flexShrink: 0,
          background: `linear-gradient(180deg, ${sel.color} 0%, transparent 100%)`,
          opacity: focused ? 1 : 0.45,
          transition: 'opacity 0.2s ease',
        }} />

        <input
          ref={inputRef}
          id="task-input"
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Describe your next mission…"
          maxLength={120}
          autoComplete="off"
          className="task-text-input"
        />

        <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0 8px', border: '1px solid rgba(255,255,255,0.05)', marginRight: '8px' }}>
          <Calendar size={12} color="var(--text-muted)" style={{ marginRight: '6px' }} />
          <input 
            type="date" 
            value={dueDate} 
            onChange={e => setDueDate(e.target.value)}
            style={{
              background: 'transparent', border: 'none', outline: 'none',
              fontFamily: 'var(--font-mono)', fontSize: '11px', color: dueDate ? 'var(--text-primary)' : 'transparent',
              cursor: 'pointer', padding: '6px 0', width: dueDate ? 'auto' : '16px'
            }}
          />
        </div>

        <motion.button
          id="add-task-btn"
          type="submit"
          disabled={!text.trim()}
          whileHover={text.trim() ? { scale: 1.04 } : {}}
          whileTap={text.trim() ? { scale: 0.93 } : {}}
          className="add-btn"
          style={{
            color:      text.trim() ? '#0a0c10' : 'var(--text-muted)',
            background: text.trim() ? 'linear-gradient(135deg, #38bdf8 0%, #7dd3fc 100%)' : 'rgba(255,255,255,0.04)',
            border:     `1px solid ${text.trim() ? 'transparent' : 'rgba(255,255,255,0.06)'}`,
            boxShadow:  text.trim() ? '0 4px 16px rgba(56,189,248,0.35)' : 'none',
            cursor:     text.trim() ? 'pointer' : 'not-allowed',
          }}
        >
          <Plus size={13} strokeWidth={2.5} />
          <span className="add-btn-label">ADD</span>
        </motion.button>
      </div>
    </form>
  );
}
