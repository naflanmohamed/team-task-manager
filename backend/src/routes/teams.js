const express = require('express');
const router = express.Router();
const {
  getTeams, getTeam, createTeam, updateTeam, deleteTeam, addMember, removeMember,
} = require('../controllers/teamsController');
const { validate, teamSchema, addMemberSchema } = require('../validations/schemas');
const { requireAuth } = require('../middleware/auth');

// All routes require authentication
router.use(requireAuth);

router.get('/',                        getTeams);
router.get('/:id',                     getTeam);
router.post('/',                       validate(teamSchema), createTeam);
router.put('/:id',                     validate(teamSchema), updateTeam);
router.delete('/:id',                  deleteTeam);
router.post('/:id/members',            validate(addMemberSchema), addMember);
router.delete('/:id/members/:userId',  removeMember);

module.exports = router;
