/**
 * controllers/taskController.js
 * ─────────────────────────────────────────────────────────
 * Pure business logic — no Express req/res concerns mixed in.
 * Each function reads/writes the store and returns plain objects.
 * The route handlers call these and format the HTTP response.
 */

const { readTasks, writeTasks } = require('../utils/fileStore');
const { randomBytes } = require('crypto');

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Generate a short unique ID */
const uid = () => randomBytes(4).toString('hex');

const VALID_PRIORITIES = ['high', 'medium', 'low'];

/**
 * Validate task input fields.
 * Returns an error message string, or null if valid.
 */
function validateTask({ text, priority }) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return 'Task text is required and must be a non-empty string.';
  }
  if (text.trim().length > 200) {
    return 'Task text must not exceed 200 characters.';
  }
  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return `Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`;
  }
  return null; // valid
}

// ── Controller Functions ──────────────────────────────────────────────────────

/**
 * GET /api/tasks
 * Returns all tasks, optionally filtered by ?status=active|done
 */
function getAllTasks(req, res, next) {
  try {
    let tasks = readTasks();

    const { status, priority } = req.query;

    if (status === 'active') tasks = tasks.filter(t => !t.completed);
    if (status === 'done')   tasks = tasks.filter(t =>  t.completed);
    if (priority && VALID_PRIORITIES.includes(priority)) {
      tasks = tasks.filter(t => t.priority === priority);
    }

    res.json({
      success: true,
      count:   tasks.length,
      data:    tasks,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/tasks/:id
 * Returns a single task by ID
 */
function getTaskById(req, res, next) {
  try {
    const tasks = readTasks();
    const task  = tasks.find(t => t.id === req.params.id);
    if (!task) {
      const err = new Error(`Task with id "${req.params.id}" not found.`);
      err.statusCode = 404;
      return next(err);
    }
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/tasks
 * Creates a new task.
 * Body: { text: string, priority?: 'high'|'medium'|'low' }
 * Returns the created task and emits a socket event via io (injected).
 */
function createTask(req, res, next) {
  try {
    const { text, priority = 'medium' } = req.body;

    const validationError = validateTask({ text, priority });
    if (validationError) {
      const err = new Error(validationError);
      err.statusCode = 400;
      return next(err);
    }

    const newTask = {
      id:        uid(),
      text:      text.trim(),
      priority,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    const tasks = readTasks();
    tasks.unshift(newTask); // new tasks go to top
    writeTasks(tasks);

    // Broadcast to all Socket.io clients
    const io = req.app.get('io');
    if (io) io.emit('taskUpdate', { action: 'add', task: newTask });

    res.status(201).json({ success: true, data: newTask });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/tasks/:id
 * Partial update — toggle completed, change text or priority.
 * Body: { completed?: boolean, text?: string, priority?: string }
 */
function updateTask(req, res, next) {
  try {
    const tasks = readTasks();
    const index = tasks.findIndex(t => t.id === req.params.id);

    if (index === -1) {
      const err = new Error(`Task with id "${req.params.id}" not found.`);
      err.statusCode = 404;
      return next(err);
    }

    const { text, priority, completed } = req.body;

    // Validate only the fields that were provided
    if (text !== undefined || priority !== undefined) {
      const validationError = validateTask({
        text:     text     ?? tasks[index].text,
        priority: priority ?? tasks[index].priority,
      });
      if (validationError) {
        const err = new Error(validationError);
        err.statusCode = 400;
        return next(err);
      }
    }

    // Apply changes
    if (text      !== undefined) tasks[index].text      = text.trim();
    if (priority  !== undefined) tasks[index].priority  = priority;
    if (completed !== undefined) tasks[index].completed = Boolean(completed);
    tasks[index].updatedAt = new Date().toISOString();

    writeTasks(tasks);

    // Broadcast toggle event
    const io = req.app.get('io');
    if (io) {
      io.emit('taskUpdate', {
        action: 'toggle',
        id:     tasks[index].id,
        task:   tasks[index],
      });
    }

    res.json({ success: true, data: tasks[index] });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/tasks/:id
 * Removes a task permanently.
 */
function deleteTask(req, res, next) {
  try {
    const tasks  = readTasks();
    const exists = tasks.find(t => t.id === req.params.id);

    if (!exists) {
      const err = new Error(`Task with id "${req.params.id}" not found.`);
      err.statusCode = 404;
      return next(err);
    }

    const updated = tasks.filter(t => t.id !== req.params.id);
    writeTasks(updated);

    // Broadcast
    const io = req.app.get('io');
    if (io) io.emit('taskUpdate', { action: 'delete', id: req.params.id });

    res.json({ success: true, message: 'Task deleted.', id: req.params.id });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/tasks/stats
 * Returns summary statistics for the dashboard sidebar.
 */
function getStats(req, res, next) {
  try {
    const tasks     = readTasks();
    const total     = tasks.length;
    const completed = tasks.filter(t =>  t.completed).length;
    const pending   = tasks.filter(t => !t.completed).length;
    const high      = tasks.filter(t => t.priority === 'high'   && !t.completed).length;
    const medium    = tasks.filter(t => t.priority === 'medium' && !t.completed).length;
    const low       = tasks.filter(t => t.priority === 'low'    && !t.completed).length;

    res.json({
      success: true,
      data: { total, completed, pending, byPriority: { high, medium, low } },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAllTasks, getTaskById, createTask, updateTask, deleteTask, getStats };
