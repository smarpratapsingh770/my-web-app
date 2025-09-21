const User = require('../models/User');
const validator = require('validator');

// Escape regex for safe use
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all tutors with filters + pagination
// @route   GET /api/users/tutors
// @access  Public
const getTutors = async (req, res) => {
  try {
    const { subject, location, minPrice, maxPrice, teachingMode, page = 1, limit = 10 } = req.query;

    // Build filter object
    let filter = { role: 'tutor' };

    if (subject) {
      filter.subjects = { $in: [new RegExp(escapeRegex(subject), 'i')] };
    }

    if (location) {
      filter.location = new RegExp(escapeRegex(location), 'i');
    }

    if (minPrice || maxPrice) {
      filter.hourlyFees = {};
      if (minPrice) filter.hourlyFees.$gte = Number(minPrice);
      if (maxPrice) filter.hourlyFees.$lte = Number(maxPrice);
    }

    if (teachingMode && teachingMode !== 'all') {
      filter.teachingMode = teachingMode;
    }

    const tutors = await User.find(filter)
      .select('-password')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .sort({ rating: -1, createdAt: -1 });

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: tutors,
      pagination: {
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        pageSize: parseInt(limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error while fetching tutors' });
  }
};

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Public
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (user) {
      res.json({ success: true, data: user });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error while fetching user' });
  }
};

// @desc    Update logged-in user's profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // General updates
    if (req.body.name) user.name = req.body.name;
    if (req.body.email && validator.isEmail(req.body.email)) {
      const emailExists = await User.findOne({ email: req.body.email, _id: { $ne: user._id } });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      user.email = req.body.email;
    }

    // Student-specific fields
    if (user.role === 'student') {
      user.class = req.body.class || user.class;
      user.subjects = req.body.subjects || user.subjects;
      user.location = req.body.location || user.location;
      user.budget = req.body.budget || user.budget;
    }

    // Tutor-specific fields
    if (user.role === 'tutor') {
      user.qualification = req.body.qualification || user.qualification;
      user.experience = req.body.experience || user.experience;
      user.hourlyFees = req.body.hourlyFees || user.hourlyFees;
      user.teachingMode = req.body.teachingMode || user.teachingMode;
      user.availability = req.body.availability || user.availability;
      user.subjects = req.body.subjects || user.subjects;
    }

    // Handle file uploads
    if (req.files) {
      if (req.files.idProof && req.files.idProof[0]) {
        user.idProof = req.files.idProof[0].path;
      }
      if (req.files.qualificationCertificates) {
        user.qualificationCertificates = req.files.qualificationCertificates.map(file => file.path);
      }
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error while updating profile' });
  }
};

module.exports = {
  getTutors,
  getUserById,
  updateProfile,
};
