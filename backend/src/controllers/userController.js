const User = require('../models/User');
const { Joi } = require('../middleware/validate');

const getUserSchema = { params: Joi.object({ id: Joi.string().hex().length(24).required() }) };
const updateUserSchema = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    name: Joi.string().min(2).max(80).optional(),
    role: Joi.string().valid('creator', 'collaborator', 'admin').optional(),
    avatarUrl: Joi.string().uri().optional(),
  }).min(1),
};

async function getUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
}

async function updateUser(req, res, next) {
  try {
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const updates = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
}

module.exports = { getUser, updateUser, getUserSchema, updateUserSchema };
