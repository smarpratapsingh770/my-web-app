const Booking = require('../models/Booking');
const User = require('../models/User');

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
const createBooking = async (req, res) => {
  try {
    const { tutorId, subject, date, timeslot, duration } = req.body;

    if (!tutorId || !subject || !date || !timeslot || !duration) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const tutor = await User.findById(tutorId);
    if (!tutor || tutor.role !== 'tutor') {
      return res.status(404).json({ message: 'Tutor not found' });
    }

    const amount = tutor.hourlyFees * duration;

    const booking = await Booking.create({
      student: req.user._id,
      tutor: tutorId,
      subject,
      date,
      timeslot,
      duration,
      amount,
      status: 'pending', // default status
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('student', 'name email')
      .populate('tutor', 'name email qualification experience hourlyFees');

    res.status(201).json(populatedBooking);
  } catch (error) {
    console.error('Booking Creation Error:', error.message);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get bookings for a user
// @route   GET /api/bookings
// @access  Private
const getBookings = async (req, res) => {
  try {
    const { role } = req.query;
    let filter = {};

    if (role === 'student') {
      filter.student = req.user._id;
    } else if (role === 'tutor') {
      filter.tutor = req.user._id;
    }

    const bookings = await Booking.find(filter)
      .populate('student', 'name email')
      .populate('tutor', 'name email qualification experience hourlyFees')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Get Bookings Error:', error.message);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:id
// @access  Private
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Ensure only the tutor or student involved can update
    if (
      booking.student.toString() !== req.user._id.toString() &&
      booking.tutor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    booking.status = status;
    const updatedBooking = await booking.save();

    const populatedBooking = await Booking.findById(updatedBooking._id)
      .populate('student', 'name email')
      .populate('tutor', 'name email qualification experience hourlyFees');

    res.json(populatedBooking);
  } catch (error) {
    console.error('Update Booking Error:', error.message);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

module.exports = {
  createBooking,
  getBookings,
  updateBookingStatus,
};
