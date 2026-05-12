/**
 * utils/fileStore.js
 * ─────────────────────────────────────────────────────────
 * Reads and writes the JSON flat-file database.
 * Acts as a lightweight substitute for a real DB (e.g. MongoDB).
 * Every write is synchronous so data is never lost mid-crash.
 */

const fs   = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/tasks.json');

/** Read all tasks from disk. Returns [] if file is empty or corrupt. */
function readTasks() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/** Overwrite the entire task list on disk. */
function writeTasks(tasks) {
  fs.writeFileSync(DB_PATH, JSON.stringify(tasks, null, 2), 'utf-8');
}

module.exports = { readTasks, writeTasks };
