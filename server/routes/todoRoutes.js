const express = require('express');
const router = express.Router();
const {
    getAllTodos,
    createTodo,
    updateTodo,
    deleteTodo
} = require('../controller/todoController');

const { requirePermission } = require('../middleware/authMiddleware');

router.get('/todos', getAllTodos);
router.post('/todos', requirePermission('todoList', 'add'), createTodo);
router.put('/todos/:id', requirePermission('todoList', 'edit'), updateTodo);
router.delete('/todos/:id', requirePermission('todoList', 'edit'), deleteTodo);

module.exports = router;
