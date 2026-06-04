const express = require('express');
const router = express.Router();
const {
  getTasks, getTask, createTask, updateTask, deleteTask, dueSoon,
} = require('../controllers/tasksController');
const { validate, taskSchema, updateTaskSchema } = require('../validations/schemas');
const { requireAuth } = require('../middleware/auth');

// All routes require authentication
router.use(requireAuth);

router.get('/due-soon',  dueSoon);
router.get('/',          getTasks);
router.get('/:id',       getTask);
router.post('/',         validate(taskSchema),       createTask);
router.put('/:id',       validate(updateTaskSchema), updateTask);
router.delete('/:id',   deleteTask);

module.exports = router;
