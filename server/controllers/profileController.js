const { clean } = require('./authController');

exports.getProfile = (req, res) => {
  res.json({ success: true, data: clean(req.user) });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: 'Name cannot be empty' });
      }
      req.user.name = trimmed;
    }
    if (phone !== undefined) {
      req.user.phone = String(phone).trim();
    }

    await req.user.save();
    res.json({ success: true, data: clean(req.user) });
  } catch (err) {
    next(err);
  }
};
