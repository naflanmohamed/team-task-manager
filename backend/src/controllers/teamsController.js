const pool = require('../config/db');

/**
 * GET /teams
 * Returns all teams the current user belongs to (as member or creator).
 */
async function getTeams(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT t.*, u.name AS creator_name,
              COUNT(DISTINCT tm.user_id)::int AS member_count
       FROM teams t
       JOIN users u ON u.id = t.creator_id
       JOIN team_members tm ON tm.team_id = t.id
       WHERE tm.user_id = $1
       GROUP BY t.id, u.name
       ORDER BY t.created_at DESC`,
      [req.user.id]
    );
    res.json({ teams: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /teams/:id
 * Returns one team with its member list (only if caller is a member).
 */
async function getTeam(req, res, next) {
  try {
    const teamId = parseInt(req.params.id);

    const { rows: teams } = await pool.query(
      `SELECT t.*, u.name AS creator_name
       FROM teams t
       JOIN users u ON u.id = t.creator_id
       WHERE t.id = $1`,
      [teamId]
    );
    if (!teams.length) return res.status(404).json({ error: 'Team not found.' });

    // Verify membership
    const { rows: membership } = await pool.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, req.user.id]
    );
    if (!membership.length) return res.status(403).json({ error: 'Access denied.' });

    // Fetch members
    const { rows: members } = await pool.query(
      `SELECT u.id, u.name, u.email, tm.role, tm.joined_at
       FROM team_members tm
       JOIN users u ON u.id = tm.user_id
       WHERE tm.team_id = $1
       ORDER BY tm.joined_at`,
      [teamId]
    );

    res.json({ team: { ...teams[0], members, currentUserRole: membership[0].role } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /teams
 * Creates a new team and adds the creator as an admin member.
 */
async function createTeam(req, res, next) {
  const client = await pool.connect();
  try {
    const { name, description } = req.body;

    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO teams (name, description, creator_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, description || null, req.user.id]
    );
    const team = rows[0];

    // Auto-add creator as admin member
    await client.query(
      'INSERT INTO team_members (team_id, user_id, role) VALUES ($1, $2, $3)',
      [team.id, req.user.id, 'admin']
    );

    await client.query('COMMIT');
    res.status(201).json({ team: { ...team, member_count: 1 } });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

/**
 * PUT /teams/:id
 * Updates team name/description. Only admins can update.
 */
async function updateTeam(req, res, next) {
  try {
    const teamId = parseInt(req.params.id);
    const { name, description } = req.body;

    const { rows: role } = await pool.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, req.user.id]
    );
    if (!role.length) return res.status(403).json({ error: 'Access denied.' });
    if (role[0].role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can update team details.' });
    }

    const { rows } = await pool.query(
      `UPDATE teams SET name = $1, description = $2
       WHERE id = $3 RETURNING *`,
      [name, description || null, teamId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Team not found.' });

    res.json({ team: rows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /teams/:id
 * Deletes the team. Only the creator can do this (bonus role-based access).
 */
async function deleteTeam(req, res, next) {
  try {
    const teamId = parseInt(req.params.id);

    const { rows } = await pool.query('SELECT creator_id FROM teams WHERE id = $1', [teamId]);
    if (!rows.length) return res.status(404).json({ error: 'Team not found.' });
    if (rows[0].creator_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the team creator can delete the team.' });
    }

    await pool.query('DELETE FROM teams WHERE id = $1', [teamId]);
    res.json({ message: 'Team deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /teams/:id/members
 * Adds a user to the team by email. Admins only.
 */
async function addMember(req, res, next) {
  try {
    const teamId = parseInt(req.params.id);
    const { email, role } = req.body;

    // Check caller is admin
    const { rows: callerRole } = await pool.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, req.user.id]
    );
    if (!callerRole.length || callerRole[0].role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can add members.' });
    }

    // Find target user
    const { rows: users } = await pool.query(
      'SELECT id, name, email FROM users WHERE email = $1',
      [email]
    );
    if (!users.length) return res.status(404).json({ error: 'No user found with that email.' });
    const target = users[0];

    // Check not already a member
    const { rows: existing } = await pool.query(
      'SELECT user_id FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, target.id]
    );
    if (existing.length) {
      return res.status(409).json({ error: 'User is already a team member.' });
    }

    await pool.query(
      'INSERT INTO team_members (team_id, user_id, role) VALUES ($1, $2, $3)',
      [teamId, target.id, role || 'member']
    );

    res.status(201).json({ member: { ...target, role: role || 'member' } });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /teams/:id/members/:userId
 * Removes a member. Admins can remove anyone; members can only remove themselves.
 */
async function removeMember(req, res, next) {
  try {
    const teamId = parseInt(req.params.id);
    const targetId = parseInt(req.params.userId);

    const { rows: callerRole } = await pool.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, req.user.id]
    );
    if (!callerRole.length) return res.status(403).json({ error: 'Access denied.' });

    const isSelf = req.user.id === targetId;
    const isAdmin = callerRole[0].role === 'admin';

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }

    await pool.query(
      'DELETE FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, targetId]
    );
    res.json({ message: 'Member removed.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTeams, getTeam, createTeam, updateTeam, deleteTeam, addMember, removeMember };
