/**
 * routes/tasks.js
 * ─────────────────────────────────────────────────────────
 * All REST endpoints for tasks.
 * Mounted at /api/tasks in index.js.
 *
 * Route table:
 *   GET    /api/tasks            → list all (query: ?status=active|done, ?priority=high|medium|low)
 *   GET    /api/tasks/stats      → summary stats
 *   GET    /api/tasks/:id        → single task
 *   POST   /api/tasks            → create task
 *   PATCH  /api/tasks/:id        → partial update (text, priority, completed)
 *   DELETE /api/tasks/:id        → delete task
 */

const router = require('express').Router();
const {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getStats,
} = require('../controllers/taskController');

// Stats MUST be before /:id so Express doesn't interpret "stats" as an id
router.get('/stats', getStats);

router.route('/')
  .get(getAllTasks)
  .post(createTask);

router.route('/:id')
  .get(getTaskById)
  .patch(updateTask)
  .delete(deleteTask);

module.exports = router;
