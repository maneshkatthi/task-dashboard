import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Check, Calendar } from 'lucide-react';

const PRIORITY_META = {
  high:   { color: '#f87171', bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)', label: 'HIGH',  bar: '#f87171' },
  medium: { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)',  border: 'rgba(251,191,36,0.25)',  label: 'MED',   bar: '#fbbf24' },
  low:    { color: '#34d399', bg: 'rgba(52,211,153,0.12)',  border: 'rgba(52,211,153,0.25)',  label: 'LOW',   bar: '#34d399' },
};

// Shared animation variants — defined OUTSIDE component so they are
// not recreated on every render.
const itemVariants = {
  initial: { opacity: 0, y: -8 },
  animate: { opacity: 1, y: 0,  transition: { type: 'spring', stiffness: 400, damping: 32 } },
  exit:    { opacity: 0, y:  8, transition: { duration: 0.18, ease: 'easeIn' } },
};

const deleteVariants = {
  initial: { opacity: 0, scale: 0.7, x: 6 },
  animate: { opacity: 1, scale: 1,   x: 0,  transition: { type: 'spring', stiffness: 500, damping: 30 } },
  exit:    { opacity: 0, scale: 0.7, x: 6,  transition: { duration: 0.12 } },
};

export default function TaskItem({ task, onToggle, onDelete, onEdit }) {
  const [hovered, setHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const inputRef = useRef(null);
  const meta = PRIORITY_META[task.priority] || PRIORITY_META.medium;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleEditSave = () => {
    if (editText.trim() && editText !== task.text && onEdit) {
      onEdit(task.id, editText.trim());
    } else {
      setEditText(task.text);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleEditSave();
    if (e.key === 'Escape') {
      setEditText(task.text);
      setIsEditing(false);
    }
  };

  return (
    <motion.li
      layout="position"
      variants={itemVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      onHoverStart={() => setHovered(true)}
      onHoverEnd={()   => setHovered(false)}
      id={`task-${task.id}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '13px 16px',
        borderRadius: '12px',
        background: hovered
          ? 'rgba(30,42,70,0.95)'
          : 'rgba(19,27,46,0.7)',
        border: `1px solid ${hovered ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.06)'}`,
        // Use CSS transition for hover — avoids Framer re-renders
        transition: 'background 0.15s ease, border-color 0.15s ease',
        position: 'relative',
        overflow: 'hidden',
        // Tell GPU this element will move — prevents layout thrashing
        willChange: 'transform, opacity',
      }}
    >
      {/* Priority left bar */}
      <span style={{
        position: 'absolute', left: 0, top: '18%',
        width: '3px', height: '64%', borderRadius: '0 3px 3px 0',
        background: meta.bar, opacity: 0.85,
      }} />

      {/* Top glow line on hover — CSS only, no Framer */}
      {hovered && (
        <span style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.35) 50%, transparent 100%)',
        }} />
      )}

      {/* Checkbox */}
      <input
        id={`check-${task.id}`}
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        className="task-checkbox"
      />

      {/* Task text or edit input */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {isEditing ? (
          <input
            ref={inputRef}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={handleEditSave}
            onKeyDown={handleKeyDown}
            style={{
              fontFamily: 'var(--font-mono)', fontSize: '13.5px', background: 'rgba(0,0,0,0.3)',
              border: '1px solid rgba(56,189,248,0.5)', borderRadius: '6px', color: 'var(--text-primary)',
              padding: '4px 8px', outline: 'none', width: '100%'
            }}
          />
        ) : (
          <span
            onDoubleClick={() => !task.completed && setIsEditing(true)}
            style={{
              fontFamily: 'var(--font-mono)', fontSize: '13.5px', lineHeight: 1.6,
              color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)',
              textDecoration: task.completed ? 'line-through' : 'none',
              textDecorationColor: 'rgba(148,163,184,0.4)', userSelect: 'none',
              transition: 'color 0.2s ease', cursor: task.completed ? 'default' : 'text',
              overflow: 'hidden', textOverflow: 'ellipsis'
            }}
          >
            {task.text}
          </span>
        )}

        {/* Due Date Display */}
        {task.due_date && !task.completed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)' }}>
            <Calendar size={10} />
            {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </div>
        )}
      </div>

      {/* Priority badge — hidden while hovered */}
      <AnimatePresence>
        {!hovered && (
          <motion.span
            key="badge"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.12 } }}
            exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.1 } }}
            style={{
              fontFamily: 'var(--font-mono)', fontSize: '9px', fontWeight: 700,
              letterSpacing: '0.18em', padding: '3px 8px', borderRadius: '6px',
              color: meta.color, background: meta.bg,
              border: `1px solid ${meta.border}`, flexShrink: 0,
            }}
          >
            {meta.label}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Completed check icon */}
      <AnimatePresence>
        {task.completed && !hovered && (
          <motion.span
            initial={{ scale: 0 }} animate={{ scale: 1, transition: { type: 'spring', stiffness: 500, damping: 28 } }}
            exit={{ scale: 0, transition: { duration: 0.1 } }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '22px', height: '22px', borderRadius: '50%',
              background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)',
              color: '#34d399', flexShrink: 0,
            }}
          >
            <Check size={12} strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>

      {/* Delete button — appears on hover */}
      <AnimatePresence>
        {hovered && (
          <motion.button
            key="del"
            variants={deleteVariants}
            initial="initial" animate="animate" exit="exit"
            id={`delete-${task.id}`}
            onClick={() => onDelete(task.id)}
            whileHover={{ scale: 1.1, transition: { duration: 0.1 } }}
            whileTap={{ scale: 0.88, transition: { duration: 0.08 } }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '32px', height: '32px', borderRadius: '9px', flexShrink: 0,
              background: 'rgba(248,113,113,0.12)',
              border: '1px solid rgba(248,113,113,0.3)',
              color: '#f87171', cursor: 'pointer',
            }}
          >
            <Trash2 size={14} />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
