/**
 * socket/socketHandler.js
 * ─────────────────────────────────────────────────────────
 * All Socket.io event logic lives here — keeps index.js clean.
 *
 * Events the CLIENT can emit to the server:
 *   addTask    { text, priority }   → creates + broadcasts
 *   toggleTask { id }               → flips completed + broadcasts
 *   deleteTask { id }               → removes + broadcasts
 *
 * Events the SERVER emits to clients:
 *   init       [taskArray]          → full list on first connect
 *   taskUpdate { action, ...data }  → single-task mutation broadcast
 */

const { readTasks, writeTasks } = require('../utils/fileStore');
const { randomBytes } = require('crypto');

const uid = () => randomBytes(4).toString('hex');

function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    const clientIp = socket.handshake.address;
    console.log(`\n  ✅  Connected    → ${socket.id}  (${clientIp})`);
    console.log(`      Clients online: ${io.engine.clientsCount}`);

    // ── Send current task list to the newly connected client ────────────────
    const tasks = readTasks();
    socket.emit('init', tasks);

    // ── ADD ─────────────────────────────────────────────────────────────────
    socket.on('addTask', ({ text, priority = 'medium' }) => {
      if (!text?.trim()) return;

      const newTask = {
        id:        uid(),
        text:      text.trim(),
        priority,
        completed: false,
        createdAt: new Date().toISOString(),
      };

      const all = readTasks();
      all.unshift(newTask);
      writeTasks(all);

      console.log(`  ➕  addTask  → "${newTask.text}" [${newTask.priority}]`);
      // Broadcast to EVERY connected client including sender
      io.emit('taskUpdate', { action: 'add', task: newTask });
    });

    // ── TOGGLE ───────────────────────────────────────────────────────────────
    socket.on('toggleTask', ({ id }) => {
      const all   = readTasks();
      const index = all.findIndex(t => t.id === id);
      if (index === -1) return;

      all[index].completed  = !all[index].completed;
      all[index].updatedAt  = new Date().toISOString();
      writeTasks(all);

      console.log(`  🔄  toggleTask → "${all[index].text}" completed=${all[index].completed}`);
      io.emit('taskUpdate', { action: 'toggle', id, task: all[index] });
    });

    // ── DELETE ───────────────────────────────────────────────────────────────
    socket.on('deleteTask', ({ id }) => {
      const all  = readTasks();
      const task = all.find(t => t.id === id);
      if (!task) return;

      writeTasks(all.filter(t => t.id !== id));
      console.log(`  🗑️   deleteTask → "${task.text}"`);
      io.emit('taskUpdate', { action: 'delete', id });
    });

    // ── DISCONNECT ───────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`  ❌  Disconnected → ${socket.id} (${reason})`);
    });
  });
}

module.exports = registerSocketHandlers;
