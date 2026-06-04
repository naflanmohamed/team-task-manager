const Joi = require('joi');

// ── Auth ──────────────────────────────────────────────────────────────────────

const registerSchema = Joi.object({
  name:     Joi.string().min(2).max(100).required(),
  email:    Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email:    Joi.string().email().required(),
  password: Joi.string().required(),
});

// ── Teams ─────────────────────────────────────────────────────────────────────

const teamSchema = Joi.object({
  name:        Joi.string().min(2).max(100).required(),
  description: Joi.string().max(500).allow('', null),
});

const addMemberSchema = Joi.object({
  email: Joi.string().email().required(),
  role:  Joi.string().valid('member', 'admin').default('member'),
});

// ── Tasks ─────────────────────────────────────────────────────────────────────

const taskSchema = Joi.object({
  title:       Joi.string().min(1).max(200).required(),
  description: Joi.string().max(2000).allow('', null),
  status:      Joi.string().valid('todo', 'in_progress', 'done').default('todo'),
  priority:    Joi.string().valid('low', 'medium', 'high').default('medium'),
  team_id:     Joi.number().integer().required(),
  assignee_id: Joi.number().integer().allow(null),
  due_date:    Joi.date().iso().allow(null),
});

const updateTaskSchema = Joi.object({
  title:       Joi.string().min(1).max(200),
  description: Joi.string().max(2000).allow('', null),
  status:      Joi.string().valid('todo', 'in_progress', 'done'),
  priority:    Joi.string().valid('low', 'medium', 'high'),
  assignee_id: Joi.number().integer().allow(null),
  due_date:    Joi.date().iso().allow(null),
}).min(1);

// ── Validate helper ───────────────────────────────────────────────────────────

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const details = error.details.map((d) => d.message);
      return res.status(422).json({ error: 'Validation failed', details });
    }
    req.body = value;
    next();
  };
}

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  teamSchema,
  addMemberSchema,
  taskSchema,
  updateTaskSchema,
};
