import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, ListTodo, CheckCircle2, Clock, Wifi, WifiOff, Flame, Activity, Sparkles, LogOut, Settings, X, KeyRound, ShieldAlert } from 'lucide-react';
import { supabase } from './lib/supabase';

import GlassCard from './components/GlassCard';
import TaskInput from './components/TaskInput';
import TaskItem  from './components/TaskItem';
import StatCard  from './components/StatCard';
import Auth      from './components/Auth';
import AdminPanel from './components/AdminPanel';

const nowStr = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const FILTER_TABS = ['ALL', 'ACTIVE', 'DONE'];

export default function App() {
  const [session,    setSession]    = useState(null);
  const [tasks,      setTasks]      = useState([]);
  const [connected,  setConnected]  = useState(false);
  const [realtimeLog, setLog]       = useState([]);
  const [filter,     setFilter]     = useState('ALL');
  const [time,       setTime]       = useState(nowStr());
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  
  // Settings modal
  const [showSettings, setShowSettings] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [settingsMsg, setSettingsMsg] = useState(null);

  // Admin modal
  const [showAdmin, setShowAdmin] = useState(false);
  const isAdmin = session?.user?.email === 'maneshkatthi@gmail.com';

  // ── Auth session setup ──────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // ── Live clock ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => setTime(nowStr()), 1000);
    return () => clearInterval(t);
  }, []);

  // ── Initial fetch ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!session) return;
    async function fetchTasks() {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) { setError(error.message); }
      else        { setTasks(data); }
      setLoading(false);
    }
    fetchTasks();
  }, [session]);

  // ── Supabase Realtime subscription ──────────────────────────────────────────
  useEffect(() => {
    if (!session) return;
    const channel = supabase
      .channel('tasks-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          const { eventType, new: newRow, old: oldRow } = payload;

          setTasks(prev => {
            if (eventType === 'INSERT') {
              // Avoid duplicates (optimistic add may have already added it)
              if (prev.find(t => t.id === newRow.id)) return prev;
              return [newRow, ...prev];
            }
            if (eventType === 'UPDATE') {
              return prev.map(t => t.id === newRow.id ? newRow : t);
            }
            if (eventType === 'DELETE') {
              return prev.filter(t => t.id !== oldRow.id);
            }
            return prev;
          });

          setLog(p => [
            { id: crypto.randomUUID(), msg: `[${nowStr()}] ${eventType} · ${newRow?.text ?? oldRow?.id}` },
            ...p.slice(0, 4),
          ]);
        }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
      });

    return () => { supabase.removeChannel(channel); };
  }, [session]);

  // ── CRUD — Optimistic updates for snappy UX ─────────────────────────────────
  const addTask = useCallback(async ({ text, priority, due_date }) => {
    // Optimistic insert
    const tempId = crypto.randomUUID();
    const optimistic = { id: tempId, text, priority, completed: false, due_date, created_at: new Date().toISOString() };
    setTasks(p => [optimistic, ...p]);

    const { data, error } = await supabase
      .from('tasks')
      .insert({ text, priority, completed: false, due_date: due_date || null })
      .select()
      .single();

    if (error) {
      // Roll back
      setTasks(p => p.filter(t => t.id !== tempId));
      setError(error.message);
    } else {
      // Replace optimistic row with real one (Realtime may also fire)
      setTasks(p => p.map(t => t.id === tempId ? data : t));
    }
  }, []);

  const toggleTask = useCallback(async (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Optimistic toggle
    setTasks(p => p.map(t => t.id === id ? { ...t, completed: !t.completed } : t));

    const { error } = await supabase
      .from('tasks')
      .update({ completed: !task.completed })
      .eq('id', id);

    if (error) {
      // Roll back
      setTasks(p => p.map(t => t.id === id ? { ...t, completed: task.completed } : t));
      setError(error.message);
    }
  }, [tasks]);

  const editTask = useCallback(async (id, newText) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Optimistic update
    setTasks(p => p.map(t => t.id === id ? { ...t, text: newText } : t));

    const { error } = await supabase
      .from('tasks')
      .update({ text: newText })
      .eq('id', id);

    if (error) {
      // Roll back
      setTasks(p => p.map(t => t.id === id ? { ...t, text: task.text } : t));
      setError(error.message);
    }
  }, [tasks]);

  const deleteTask = useCallback(async (id) => {
    // Optimistic delete
    setTasks(p => p.filter(t => t.id !== id));

    const { error } = await supabase.from('tasks').delete().eq('id', id);

    if (error) {
      setError(error.message);
      // Re-fetch to restore state
      const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
      if (data) setTasks(data);
    }
  }, []);

  const clearDone = useCallback(async () => {
    setTasks(p => p.filter(t => !t.completed));
    const { error } = await supabase.from('tasks').delete().eq('completed', true);
    if (error) setError(error.message);
  }, []);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!newPassword) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setSettingsMsg({ type: 'error', text: error.message });
    } else {
      setSettingsMsg({ type: 'success', text: 'Password updated successfully!' });
      setNewPassword('');
    }
  };

  // ── Derived stats ────────────────────────────────────────────────────────────
  const total     = tasks.length;
  const completed = tasks.filter(t =>  t.completed).length;
  const pending   = tasks.filter(t => !t.completed).length;
  const highCount = tasks.filter(t => t.priority === 'high' && !t.completed).length;
  const progress  = total > 0 ? Math.round((completed / total) * 100) : 0;
  const circumference = 2 * Math.PI * 30;

  const visibleTasks =
    filter === 'ACTIVE' ? tasks.filter(t => !t.completed) :
    filter === 'DONE'   ? tasks.filter(t =>  t.completed) : tasks;

  if (!session) {
    return <Auth />;
  }

  return (
    <div className="app-wrapper">

      {/* ── HEADER ── */}
      <motion.header
        className="app-header"
        initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="header-brand">
          <div className="header-icon">
            <LayoutDashboard size={20} color="#38bdf8" />
          </div>
          <div>
            <h1>TASK COMMAND</h1>
            <p>POWERED BY SUPABASE REALTIME</p>
          </div>
        </div>

        <div className="header-controls">
          <div className="clock-badge">{time}</div>
          <motion.div
            className="connection-badge"
            animate={connected ? { scale: [1,1.03,1] } : {}}
            transition={{ repeat: Infinity, duration: 2 }}
            style={{
              color:      connected ? '#34d399' : '#f87171',
              background: connected ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)',
              border: `1px solid ${connected ? 'rgba(52,211,153,0.3)' : 'rgba(248,113,113,0.3)'}`,
            }}
          >
            {connected ? <Wifi size={13}/> : <WifiOff size={13}/>}
            {connected ? 'LIVE' : 'CONNECTING…'}
          </motion.div>
          
          {/* Admin Button */}
          {isAdmin && (
            <motion.button
              onClick={() => setShowAdmin(true)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171', padding: '6px 12px', borderRadius: '20px', fontFamily: 'var(--font-mono)', fontSize: '10px', cursor: 'pointer', marginLeft: '8px' }}
            >
              <ShieldAlert size={13} />
              ADMIN
            </motion.button>
          )}

          {/* Settings Button */}
          <motion.button
            onClick={() => setShowSettings(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)', color: '#38bdf8', padding: '6px 12px', borderRadius: '20px', fontFamily: 'var(--font-mono)', fontSize: '10px', cursor: 'pointer', marginLeft: '8px' }}
          >
            <Settings size={13} />
            SETTINGS
          </motion.button>

          <motion.button
            onClick={() => supabase.auth.signOut()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)', padding: '6px 12px', borderRadius: '20px', fontFamily: 'var(--font-mono)', fontSize: '10px', cursor: 'pointer', marginLeft: '12px' }}
          >
            <LogOut size={13} />
            LOGOUT
          </motion.button>
        </div>
      </motion.header>

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}
            style={{ marginBottom: '16px', padding: '12px 20px', borderRadius: '12px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#f87171', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            ⚠ {error}
            <button onClick={() => setError(null)} style={{ color: '#f87171', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>×</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal Overlay */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', padding: '20px' }}
          >
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}>
              <GlassCard glow="cyan" style={{ padding: '32px', width: '100%', maxWidth: '400px', position: 'relative' }}>
                <button onClick={() => {setShowSettings(false); setSettingsMsg(null); setNewPassword('');}} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--text-primary)', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Settings size={20} color="#38bdf8" /> Account Settings
                </h3>

                <div style={{ marginBottom: '24px' }}>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Logged in as:</p>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', color: '#38bdf8' }}>{session.user.email}</p>
                </div>

                <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <label style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-muted)' }}>UPDATE PASSWORD</label>
                  <div style={{ position: 'relative' }}>
                    <KeyRound size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input 
                      type="password" required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="New secure password"
                      style={{ width: '100%', padding: '10px 12px 10px 38px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '13px', outline: 'none' }}
                    />
                  </div>
                  <button type="submit" style={{ padding: '10px', background: 'rgba(56,189,248,0.1)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.3)', borderRadius: '8px', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 700, cursor: 'pointer', marginTop: '8px' }}>
                    SAVE NEW PASSWORD
                  </button>
                </form>

                {settingsMsg && (
                  <div style={{ marginTop: '16px', padding: '10px', borderRadius: '8px', fontSize: '11px', fontFamily: 'var(--font-mono)', background: settingsMsg.type === 'error' ? 'rgba(248,113,113,0.1)' : 'rgba(52,211,153,0.1)', color: settingsMsg.type === 'error' ? '#f87171' : '#34d399', border: `1px solid ${settingsMsg.type === 'error' ? 'rgba(248,113,113,0.3)' : 'rgba(52,211,153,0.3)'}` }}>
                    {settingsMsg.text}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Admin Modal Overlay */}
      <AnimatePresence>
        {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
      </AnimatePresence>

      {/* ── BENTO GRID ── */}
      <div className="bento-grid">

        {/* ══ LEFT ══ */}
        <div className="main-col">

          {/* Input card */}
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1, duration:0.45 }}>
            <GlassCard glow="cyan" style={{ padding: '24px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'18px' }}>
                <span style={{ width:'6px', height:'6px', borderRadius:'50%', background:'#38bdf8', boxShadow:'0 0 8px rgba(56,189,248,0.8)' }}/>
                <span style={{ fontFamily:'var(--font-mono)', fontSize:'10px', letterSpacing:'0.25em', color:'var(--text-muted)' }}>NEW TASK</span>
              </div>
              <TaskInput onAdd={addTask} />
            </GlassCard>
          </motion.div>

          {/* Task list card */}
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.18, duration:0.45 }}>
            <GlassCard style={{ padding: '24px' }}>
              <div className="queue-header">
                <div className="queue-label">
                  <ListTodo size={16} color="#38bdf8" />
                  <span style={{ fontFamily:'var(--font-mono)', fontSize:'10px', letterSpacing:'0.25em', color:'var(--text-muted)' }}>TASK QUEUE</span>
                  <span style={{ fontFamily:'var(--font-mono)', fontSize:'10px', fontWeight:700, padding:'2px 8px', borderRadius:'6px', background:'rgba(56,189,248,0.12)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.2)' }}>
                    {loading ? '…' : visibleTasks.length}
                  </span>
                </div>
                <div className="filter-tabs">
                  {FILTER_TABS.map(tab => {
                    const count = tab==='ALL' ? total : tab==='ACTIVE' ? pending : completed;
                    return (
                      <motion.button key={tab} id={`filter-${tab}`} onClick={() => setFilter(tab)}
                        whileHover={{ scale:1.04 }} whileTap={{ scale:0.94 }}
                        style={{ fontFamily:'var(--font-mono)', fontSize:'9px', fontWeight:700, letterSpacing:'0.15em', padding:'5px 12px', borderRadius:'8px', cursor:'pointer', border:'none', transition:'all 0.15s ease', color: filter===tab ? '#38bdf8' : 'var(--text-muted)', background: filter===tab ? 'rgba(56,189,248,0.12)' : 'transparent' }}
                      >
                        {tab} {count > 0 && <span style={{ opacity:0.6 }}>·{count}</span>}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ position:'relative', height:'4px', borderRadius:'99px', background:'rgba(255,255,255,0.05)', marginBottom:'20px', overflow:'hidden' }}>
                <motion.div initial={{ width:0 }} animate={{ width:`${progress}%` }} transition={{ duration:0.7, ease:'easeOut' }}
                  style={{ position:'absolute', inset:0, background:'linear-gradient(90deg, #38bdf8 0%, #7dd3fc 100%)', boxShadow:'0 0 12px rgba(56,189,248,0.6)', borderRadius:'99px' }}
                />
              </div>

              {/* Task list */}
              <motion.ul layout style={{ display:'flex', flexDirection:'column', gap:'8px', minHeight:'120px', listStyle:'none' }}>
                <AnimatePresence mode="popLayout">
                  {loading ? (
                    <motion.li key="loading" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
                      style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'48px 0', gap:'12px' }}
                    >
                      <motion.div animate={{ rotate:360 }} transition={{ repeat:Infinity, duration:1, ease:'linear' }}
                        style={{ width:'20px', height:'20px', borderRadius:'50%', border:'2px solid rgba(56,189,248,0.2)', borderTopColor:'#38bdf8' }}
                      />
                      <span style={{ fontFamily:'var(--font-mono)', fontSize:'12px', color:'var(--text-muted)' }}>Loading from Supabase…</span>
                    </motion.li>
                  ) : visibleTasks.length === 0 ? (
                    <motion.li key="empty" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
                      style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'48px 0', gap:'12px' }}
                    >
                      <Sparkles size={28} color="var(--text-muted)" style={{ opacity:0.4 }} />
                      <span style={{ fontFamily:'var(--font-mono)', fontSize:'12px', color:'var(--text-muted)', letterSpacing:'0.1em' }}>
                        {filter==='DONE' ? 'No completed tasks' : 'Queue is empty — ship it!'}
                      </span>
                    </motion.li>
                  ) : (
                    visibleTasks.map(task => (
                      <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} onEdit={editTask} />
                    ))
                  )}
                </AnimatePresence>
              </motion.ul>

              <AnimatePresence>
                {completed > 0 && !loading && (
                  <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}
                    style={{ marginTop:'16px', paddingTop:'16px', borderTop:'1px solid rgba(255,255,255,0.06)', display:'flex', justifyContent:'space-between', alignItems:'center' }}
                  >
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'11px', color:'var(--text-muted)' }}>{progress}% complete</span>
                    <motion.button id="clear-completed-btn" onClick={clearDone} whileHover={{ scale:1.04 }} whileTap={{ scale:0.94 }}
                      style={{ fontFamily:'var(--font-mono)', fontSize:'10px', fontWeight:700, letterSpacing:'0.12em', padding:'6px 14px', borderRadius:'8px', color:'#f87171', background:'rgba(248,113,113,0.08)', border:'1px solid rgba(248,113,113,0.25)', cursor:'pointer' }}
                    >
                      CLEAR DONE
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </GlassCard>
          </motion.div>

          {/* Realtime event log */}
          <AnimatePresence>
            {realtimeLog.length > 0 && (
              <motion.div key="log" initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}>
                <GlassCard style={{ padding:'18px 24px' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'12px' }}>
                    <Activity size={13} color="#34d399" />
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'9px', letterSpacing:'0.25em', color:'var(--text-muted)' }}>SUPABASE REALTIME LOG</span>
                  </div>
                  {realtimeLog.map(l => (
                    <motion.p key={l.id} initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }}
                      style={{ fontFamily:'var(--font-mono)', fontSize:'11px', color:'#34d399', opacity:0.75, marginBottom:'4px' }}>
                      {l.msg}
                    </motion.p>
                  ))}
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ══ RIGHT SIDEBAR ══ */}
        <div className="sidebar-col">

          {/* Mission panel */}
          <motion.div initial={{ opacity:0, x:24 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.2, duration:0.45 }}>
            <GlassCard glow="cyan" style={{ padding:'28px' }}>
              <p style={{ fontFamily:'var(--font-mono)', fontSize:'9px', letterSpacing:'0.3em', color:'var(--text-muted)', marginBottom:'10px' }}>◈ MISSION CONTROL</p>
              <h2 style={{ fontFamily:'var(--font-display)', fontSize:'28px', fontWeight:800, lineHeight:1.15, color:'var(--text-primary)' }}>
                Stay in<br />
                <span style={{ color:'#38bdf8', textShadow:'0 0 24px rgba(56,189,248,0.5)' }}>the flow.</span>
              </h2>
              <p style={{ fontFamily:'var(--font-mono)', fontSize:'12px', color:'var(--text-secondary)', marginTop:'14px', lineHeight:1.7 }}>
                {loading ? 'Syncing with Supabase…' : pending === 0 ? '🚀 All clear — nothing pending!' : `${pending} task${pending!==1?'s':''} awaiting execution.`}
              </p>
              <div style={{ marginTop:'20px', display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ flex:1, height:'3px', borderRadius:'99px', background:'rgba(255,255,255,0.06)', overflow:'hidden' }}>
                  <motion.div initial={{ width:0 }} animate={{ width:`${progress}%` }} transition={{ duration:1, ease:'easeOut', delay:0.5 }}
                    style={{ height:'100%', background:'linear-gradient(90deg,#38bdf8,#7dd3fc)', borderRadius:'99px' }}
                  />
                </div>
                <span style={{ fontFamily:'var(--font-mono)', fontSize:'11px', color:'#38bdf8', fontWeight:600, flexShrink:0 }}>{progress}%</span>
              </div>
            </GlassCard>
          </motion.div>

          {/* Stat grid */}
          <motion.div initial={{ opacity:0, x:24 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.28, duration:0.45 }}>
            <div className="stat-grid">
              <StatCard label="TOTAL"    value={total}     icon={ListTodo}    color="cyan"    delay={0.32} />
              <StatCard label="DONE"     value={completed} icon={CheckCircle2} color="emerald" delay={0.38} />
              <StatCard label="PENDING"  value={pending}   icon={Clock}       color="amber"   delay={0.44} />
              <StatCard label="CRITICAL" value={highCount} icon={Flame}       color="rose"    delay={0.50} />
            </div>
          </motion.div>

          {/* Completion ring */}
          <motion.div initial={{ opacity:0, x:24 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.56, duration:0.45 }}>
            <GlassCard style={{ padding:'24px' }}>
              <p style={{ fontFamily:'var(--font-mono)', fontSize:'9px', letterSpacing:'0.3em', color:'var(--text-muted)', marginBottom:'20px' }}>◈ COMPLETION RATE</p>
              <div style={{ display:'flex', alignItems:'center', gap:'24px' }}>
                <div style={{ position:'relative', flexShrink:0, width:'80px', height:'80px' }}>
                  <svg width="80" height="80" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="30" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7"/>
                    <motion.circle cx="40" cy="40" r="30" fill="none" stroke="url(#grad)" strokeWidth="7" strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: circumference * (1 - progress/100) }}
                      transition={{ duration:1, ease:'easeOut', delay:0.6 }}
                      style={{ transformOrigin:'center', transform:'rotate(-90deg)' }}
                    />
                    <defs>
                      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#38bdf8"/>
                        <stop offset="100%" stopColor="#7dd3fc"/>
                      </linearGradient>
                    </defs>
                  </svg>
                  <span style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'var(--font-display)', fontSize:'16px', fontWeight:800, color:'#38bdf8' }}>
                    {progress}%
                  </span>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                  {[
                    { label:'Completed', val: completed, color:'#34d399' },
                    { label:'Pending',   val: pending,   color:'#fbbf24' },
                    { label:'Critical',  val: highCount, color:'#f87171' },
                  ].map(item => (
                    <div key={item.label} style={{ display:'flex', alignItems:'center', gap:'8px', fontFamily:'var(--font-mono)', fontSize:'12px' }}>
                      <span style={{ width:'7px', height:'7px', borderRadius:'50%', background:item.color, flexShrink:0 }}/>
                      <span style={{ color:'var(--text-muted)' }}>{item.label}</span>
                      <span style={{ marginLeft:'auto', fontWeight:600, color:item.color }}>{item.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Supabase status card */}
          <motion.div initial={{ opacity:0, x:24 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.62, duration:0.45 }}>
            <GlassCard style={{ padding:'18px 24px' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <p style={{ fontFamily:'var(--font-mono)', fontSize:'9px', letterSpacing:'0.25em', color:'var(--text-muted)', marginBottom:'6px' }}>◈ SUPABASE REALTIME</p>
                  <p style={{ fontFamily:'var(--font-mono)', fontSize:'11px', color: connected ? '#34d399' : '#fbbf24' }}>
                    {connected ? '● Channel subscribed · postgres_changes' : '○ Connecting to channel…'}
                  </p>
                </div>
                <div style={{ position:'relative', width:'12px', height:'12px' }}>
                  <motion.div
                    animate={connected ? { scale:[1,2.2,1], opacity:[0.7,0,0.7] } : { opacity:0.25 }}
                    transition={{ repeat:Infinity, duration:1.8 }}
                    style={{ position:'absolute', inset:0, borderRadius:'50%', background: connected ? '#34d399' : '#fbbf24' }}
                  />
                  <div style={{ position:'relative', width:'12px', height:'12px', borderRadius:'50%', background: connected ? '#34d399' : '#fbbf24' }}/>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
