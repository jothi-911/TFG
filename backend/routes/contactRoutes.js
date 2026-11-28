const express = require('express');
const router = express.Router();
const ContactRequest = require('../models/ContactRequest');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// @route   POST /api/contact
// @desc    Submit a contact us request
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const contactReq = await ContactRequest.create({
      user: user._id,
      userName: user.name,
      userEmail: user.email,
      message: req.body.message || 'Clicked on Contact Us'
    });

    res.status(201).json(contactReq);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/contact
// @desc    Get all contact requests (Admin only ideally, but keeping simple for now)
// @access  Public (for admin dashboard simplicity in this project)
router.get('/', async (req, res) => {
  try {
    const requests = await ContactRequest.find({}).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/contact/:id
// @desc    Mark contact request as resolved
// @access  Public (for admin)
router.put('/:id', async (req, res) => {
  try {
    const reqItem = await ContactRequest.findById(req.params.id);
    if (reqItem) {
      reqItem.status = 'resolved';
      await reqItem.save();
      res.json(reqItem);
    } else {
      res.status(404).json({ message: 'Request not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
