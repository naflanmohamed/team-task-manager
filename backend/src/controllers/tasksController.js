const pool = require('../config/db');

/** Helper: verify the current user is a member of teamId */
async function assertMember(teamId, userId) {
  const { rows } = await pool.query(
    'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, userId]
  );
  return rows[0] || null;
}

/**
 * GET /tasks
 * Returns tasks across all teams the user belongs to.
 * Supports query filters: team_id, assignee_id, status, priority, search
 */
async function getTasks(req, res, next) {
  try {
    const { team_id, assignee_id, status, priority, search } = req.query;
    const params = [req.user.id];
    const conditions = ['tm.user_id = $1'];

    if (team_id) {
      params.push(parseInt(team_id));
      conditions.push(`t.team_id = $${params.length}`);
    }
    if (assignee_id) {
      params.push(parseInt(assignee_id));
      conditions.push(`t.assignee_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`t.status = $${params.length}`);
    }
    if (priority) {
      params.push(priority);
      conditions.push(`t.priority = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT t.*,
              teams.name      AS team_name,
              a.name          AS assignee_name,
              a.email         AS assignee_email,
              c.name          AS creator_name
       FROM tasks t
       JOIN teams ON teams.id = t.team_id
       JOIN team_members tm ON tm.team_id = t.team_id
       LEFT JOIN users a ON a.id = t.assignee_id
       LEFT JOIN users c ON c.id = t.creator_id
       ${where}
       ORDER BY t.created_at DESC`,
      params
    );
    res.json({ tasks: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /tasks/:id
 * Returns a single task (caller must be a team member).
 */
async function getTask(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT t.*,
              teams.name  AS team_name,
              a.name      AS assignee_name,
              a.email     AS assignee_email,
              c.name      AS creator_name
       FROM tasks t
       JOIN teams ON teams.id = t.team_id
       LEFT JOIN users a ON a.id = t.assignee_id
       LEFT JOIN users c ON c.id = t.creator_id
       WHERE t.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Task not found.' });

    const task = rows[0];
    const membership = await assertMember(task.team_id, req.user.id);
    if (!membership) return res.status(403).json({ error: 'Access denied.' });

    res.json({ task });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /tasks
 * Creates a new task. The caller must belong to the target team.
 * The assignee (if given) must also be a team member.
 */
async function createTask(req, res, next) {
  try {
    const { title, description, status, priority, team_id, assignee_id, due_date } = req.body;

    const membership = await assertMember(team_id, req.user.id);
    if (!membership) return res.status(403).json({ error: 'You are not a member of this team.' });

    if (assignee_id) {
      const assigneeMembership = await assertMember(team_id, assignee_id);
      if (!assigneeMembership) {
        return res.status(422).json({ error: 'Assignee must be a member of the team.' });
      }
    }

    const { rows } = await pool.query(
      `INSERT INTO tasks (title, description, status, priority, team_id, assignee_id, creator_id, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [title, description || null, status, priority, team_id, assignee_id || null, req.user.id, due_date || null]
    );

    // Fetch enriched version
    const { rows: enriched } = await pool.query(
      `SELECT t.*, teams.name AS team_name, a.name AS assignee_name, c.name AS creator_name
       FROM tasks t
       JOIN teams ON teams.id = t.team_id
       LEFT JOIN users a ON a.id = t.assignee_id
       LEFT JOIN users c ON c.id = t.creator_id
       WHERE t.id = $1`,
      [rows[0].id]
    );

    res.status(201).json({ task: enriched[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /tasks/:id
 * Updates a task. Only team members can update; only creator/admin can reassign.
 */
async function updateTask(req, res, next) {
  try {
    const taskId = parseInt(req.params.id);
    const updates = req.body;

    const { rows: taskRows } = await pool.query('SELECT * FROM tasks WHERE id = $1', [taskId]);
    if (!taskRows.length) return res.status(404).json({ error: 'Task not found.' });
    const task = taskRows[0];

    const membership = await assertMember(task.team_id, req.user.id);
    if (!membership) return res.status(403).json({ error: 'Access denied.' });

    const fields = [];
    const params = [];

    const allowed = ['title', 'description', 'status', 'priority', 'assignee_id', 'due_date'];
    for (const key of allowed) {
      if (key in updates) {
        params.push(updates[key] ?? null);
        fields.push(`${key} = $${params.length}`);
      }
    }

    if (!fields.length) return res.status(422).json({ error: 'No valid fields to update.' });

    params.push(new Date()); // updated_at
    fields.push(`updated_at = $${params.length}`);

    params.push(taskId);
    const { rows } = await pool.query(
      `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    );

    const { rows: enriched } = await pool.query(
      `SELECT t.*, teams.name AS team_name, a.name AS assignee_name, c.name AS creator_name
       FROM tasks t
       JOIN teams ON teams.id = t.team_id
       LEFT JOIN users a ON a.id = t.assignee_id
       LEFT JOIN users c ON c.id = t.creator_id
       WHERE t.id = $1`,
      [rows[0].id]
    );

    res.json({ task: enriched[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /tasks/:id
 * Deletes a task. Only the task creator or a team admin may delete.
 */
async function deleteTask(req, res, next) {
  try {
    const taskId = parseInt(req.params.id);

    const { rows } = await pool.query('SELECT * FROM tasks WHERE id = $1', [taskId]);
    if (!rows.length) return res.status(404).json({ error: 'Task not found.' });
    const task = rows[0];

    const membership = await assertMember(task.team_id, req.user.id);
    if (!membership) return res.status(403).json({ error: 'Access denied.' });

    const isCreator = task.creator_id === req.user.id;
    const isAdmin = membership.role === 'admin';

    if (!isCreator && !isAdmin) {
      return res.status(403).json({ error: 'Only the task creator or a team admin can delete this task.' });
    }

    await pool.query('DELETE FROM tasks WHERE id = $1', [taskId]);
    res.json({ message: 'Task deleted.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /tasks/due-soon
 * Returns tasks due within the next 3 days assigned to the current user (bonus feature).
 */
async function dueSoon(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT t.*, teams.name AS team_name
       FROM tasks t
       JOIN teams ON teams.id = t.team_id
       JOIN team_members tm ON tm.team_id = t.team_id AND tm.user_id = $1
       WHERE t.assignee_id = $1
         AND t.due_date IS NOT NULL
         AND t.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '3 days'
         AND t.status != 'done'
       ORDER BY t.due_date`,
      [req.user.id]
    );
    res.json({ tasks: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, dueSoon };
