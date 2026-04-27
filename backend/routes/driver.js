const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const { authMiddleware, driverOnly } = require('../middleware/auth');

// Multer setup for truck images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/trucks'));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'truck-' + unique + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    if (allowed.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

// POST /api/driver/profile  - Save driver truck details (Step 2 + 3 of registration)
router.post('/profile', authMiddleware, driverOnly, upload.array('images', 6), async (req, res) => {
  const {
    vehicle_type, vehicle_type_custom, truck_model,
    height, width, length, carrying_capacity,
    cost_per_km, num_tyres, four_by_four, primary_image_index
  } = req.body;

  if (!vehicle_type || !cost_per_km) {
    return res.status(400).json({ error: 'Vehicle type and cost per km are required.' });
  }

  try {
    const images = req.files ? req.files.map(f => '/uploads/trucks/' + f.filename) : [];
    const primaryIdx = parseInt(primary_image_index) || 0;
    const primary_image = images[primaryIdx] || images[0] || null;

    // Check if profile already exists
    const existing = await pool.query('SELECT id FROM driver_profiles WHERE user_id = $1', [req.user.id]);

    if (existing.rows.length > 0) {
      // Update
      await pool.query(
        `UPDATE driver_profiles SET
          vehicle_type=$1, vehicle_type_custom=$2, truck_model=$3,
          height=$4, width=$5, length=$6, carrying_capacity=$7,
          cost_per_km=$8, num_tyres=$9, four_by_four=$10,
          primary_image=$11, images=$12, updated_at=NOW()
         WHERE user_id=$13`,
        [
          vehicle_type, vehicle_type_custom || null, truck_model,
          height, width, length, carrying_capacity,
          cost_per_km, num_tyres, four_by_four === 'true',
          primary_image, images, req.user.id
        ]
      );
    } else {
      await pool.query(
        `INSERT INTO driver_profiles
          (user_id, vehicle_type, vehicle_type_custom, truck_model,
           height, width, length, carrying_capacity,
           cost_per_km, num_tyres, four_by_four, primary_image, images)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          req.user.id, vehicle_type, vehicle_type_custom || null, truck_model,
          height, width, length, carrying_capacity,
          cost_per_km, num_tyres, four_by_four === 'true',
          primary_image, images
        ]
      );
    }

    res.json({ message: 'Driver profile saved successfully.' });
  } catch (err) {
    console.error('Driver profile error:', err);
    res.status(500).json({ error: 'Failed to save driver profile.' });
  }
});

// GET /api/driver/profile
router.get('/profile', authMiddleware, driverOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.phone, u.email, u.rating, u.total_ratings,
              dp.*
       FROM users u
       LEFT JOIN driver_profiles dp ON u.id = dp.user_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json(result.rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

// POST /api/driver/availability  - Set available with live location
router.post('/availability', authMiddleware, driverOnly, async (req, res) => {
  const { latitude, longitude } = req.body;

  if (!latitude || !longitude) {
    return res.status(400).json({ error: 'Location coordinates required.' });
  }

  try {
    // Upsert availability
    await pool.query(
      `INSERT INTO driver_availability (driver_id, latitude, longitude, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (driver_id) DO UPDATE
       SET latitude=$2, longitude=$3, updated_at=NOW()`,
      [req.user.id, latitude, longitude]
    );

    res.json({ message: 'You are now available for rides!' });
  } catch (err) {
    console.error('Availability error:', err);
    res.status(500).json({ error: 'Failed to update availability.' });
  }
});

// DELETE /api/driver/availability  - Set not available
router.delete('/availability', authMiddleware, driverOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM driver_availability WHERE driver_id = $1', [req.user.id]);
    res.json({ message: 'You are now offline.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update availability.' });
  }
});

// GET /api/driver/availability/status
router.get('/availability/status', authMiddleware, driverOnly, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM driver_availability WHERE driver_id = $1',
      [req.user.id]
    );
    res.json({ available: result.rows.length > 0, data: result.rows[0] || null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get availability.' });
  }
});

// GET /api/driver/rides  - Driver's ride history
router.get('/rides', authMiddleware, driverOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.name as customer_name, u.phone as customer_phone, u.rating as customer_rating
       FROM rides r
       JOIN users u ON r.customer_id = u.id
       WHERE r.driver_id = $1
       ORDER BY r.requested_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rides.' });
  }
});

// GET /api/driver/pending-requests  - Pending ride requests for this driver
router.get('/pending-requests', authMiddleware, driverOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.name as customer_name, u.phone as customer_phone, u.rating as customer_rating
       FROM rides r
       JOIN users u ON r.customer_id = u.id
       WHERE r.driver_id = $1 AND r.status = 'pending'
       ORDER BY r.requested_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch requests.' });
  }
});

// PATCH /api/driver/rides/:id/accept
router.patch('/rides/:id/accept', authMiddleware, driverOnly, async (req, res) => {
  try {
    const ride = await pool.query('SELECT * FROM rides WHERE id=$1 AND driver_id=$2', [req.params.id, req.user.id]);
    if (ride.rows.length === 0) return res.status(404).json({ error: 'Ride not found.' });
    if (ride.rows[0].status !== 'pending') return res.status(400).json({ error: 'Ride is no longer pending.' });

    await pool.query(
      `UPDATE rides SET status='accepted', accepted_at=NOW() WHERE id=$1`,
      [req.params.id]
    );
    res.json({ message: 'Ride accepted!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to accept ride.' });
  }
});

// PATCH /api/driver/rides/:id/cancel
router.patch('/rides/:id/cancel', authMiddleware, driverOnly, async (req, res) => {
  const { reason } = req.body;
  try {
    const ride = await pool.query('SELECT * FROM rides WHERE id=$1 AND driver_id=$2', [req.params.id, req.user.id]);
    if (ride.rows.length === 0) return res.status(404).json({ error: 'Ride not found.' });

    const wasAccepted = ride.rows[0].status === 'accepted';
    await pool.query(
      `UPDATE rides SET status='cancelled', cancelled_at=NOW(), cancel_reason=$1 WHERE id=$2`,
      [reason || null, req.params.id]
    );

    // Rating penalty if driver cancels after accepting
    if (wasAccepted) {
      await pool.query(
        `UPDATE users SET
          rating = GREATEST(1, ((rating * total_ratings) - 2) / NULLIF(total_ratings, 0)),
          total_ratings = total_ratings + 1
         WHERE id = $1`,
        [req.user.id]
      );
    }

    res.json({ message: 'Ride cancelled.', penalty: wasAccepted ? 'Rating penalty applied.' : null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel ride.' });
  }
});

// PATCH /api/driver/rides/:id/start
router.patch('/rides/:id/start', authMiddleware, driverOnly, async (req, res) => {
  try {
    await pool.query(
      `UPDATE rides SET status='in_progress', started_at=NOW() WHERE id=$1 AND driver_id=$2 AND status='accepted'`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Ride started.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start ride.' });
  }
});

// PATCH /api/driver/rides/:id/complete
router.patch('/rides/:id/complete', authMiddleware, driverOnly, async (req, res) => {
  try {
    await pool.query(
      `UPDATE rides SET status='completed', completed_at=NOW() WHERE id=$1 AND driver_id=$2 AND status='in_progress'`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Ride marked as completed.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to complete ride.' });
  }
});

module.exports = router;
