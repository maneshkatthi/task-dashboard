import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, X, Battery, Globe, Clock, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import GlassCard from './GlassCard';

export default function AdminPanel({ onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLogs() {
      // Fetch latest 50 logins
      const { data, error } = await supabase
        .from('login_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (data) setLogs(data);
      if (error) console.error("Error fetching logs:", error);
      setLoading(false);
    }
    fetchLogs();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', padding: '20px' }}
    >
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} style={{ width: '100%', maxWidth: '800px' }}>
        <GlassCard glow="rose" style={{ padding: '32px', position: 'relative', maxHeight: '80vh', overflowY: 'auto' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={24} />
          </button>
          
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: '#f87171', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldAlert size={28} />
            ADMINISTRATOR LOGS
          </h2>

          {loading ? (
            <p style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>Loading secured logs...</p>
          ) : (
            <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '12px', textAlign: 'left', minWidth: '600px' }}>
                <thead style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                  <tr>
                    <th style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}><User size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }}/>USER</th>
                    <th style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}><Clock size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }}/>TIME</th>
                    <th style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}><Globe size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }}/>IP ADDRESS</th>
                    <th style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}><Battery size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }}/>BATTERY</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '12px 16px', color: '#7dd3fc' }}>{log.email}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-primary)' }}>{new Date(log.created_at).toLocaleString()}</td>
                      <td style={{ padding: '12px 16px', color: '#f87171' }}>{log.ip_address || 'Unknown'}</td>
                      <td style={{ padding: '12px 16px', color: '#34d399' }}>{log.battery_level !== null ? `${log.battery_level}%` : 'N/A'}</td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan="4" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>No login logs found. Run a login to generate logs.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </motion.div>
    </motion.div>
  );
}
