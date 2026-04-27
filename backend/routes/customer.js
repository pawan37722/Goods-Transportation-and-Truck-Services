const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware, customerOnly } = require('../middleware/auth');

// Radius limits per vehicle type (km)
const RADIUS_MAP = {
  'Mini Truck': 5,
  'Pickup': 5,
  'Small Truck': 10,
  'Large Truck': 15,
  'Heavy Duty Truck': 20,
  'Container Truck': 20,
  'Others': 25
};

// Haversine formula for distance in km
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// GET /api/customer/profile
router.get('/profile', authMiddleware, customerOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.phone, u.email, u.rating, u.total_ratings, cp.address
       FROM users u
       LEFT JOIN customer_profiles cp ON u.id = cp.user_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json(result.rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

// PUT /api/customer/profile
router.put('/profile', authMiddleware, customerOnly, async (req, res) => {
  const { name, address } = req.body;
  try {
    if (name) {
      await pool.query('UPDATE users SET name=$1, updated_at=NOW() WHERE id=$2', [name, req.user.id]);
    }
    if (address) {
      await pool.query(
        `INSERT INTO customer_profiles (user_id, address) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET address=$2`,
        [req.user.id, address]
      );
    }
    res.json({ message: 'Profile updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// POST /api/customer/search-drivers
// Find available drivers near the customer
router.post('/search-drivers', authMiddleware, customerOnly, async (req, res) => {
  const {
    pickup_lat, pickup_lng,
    vehicle_type,
    goods_height, goods_width, goods_length, goods_type
  } = req.body;

  if (!pickup_lat || !pickup_lng || !vehicle_type) {
    return res.status(400).json({ error: 'Location and vehicle type are required.' });
  }

  const radius = RADIUS_MAP[vehicle_type] || 10;

  try {
    // Get all available drivers
    const available = await pool.query(
      `SELECT da.driver_id, da.latitude, da.longitude,
              u.name, u.rating, u.total_ratings,
              dp.vehicle_type, dp.vehicle_type_custom, dp.truck_model,
              dp.cost_per_km, dp.carrying_capacity, dp.primary_image,
              dp.height as truck_height, dp.width as truck_width, dp.length as truck_length,
              dp.four_by_four, dp.num_tyres
       FROM driver_availability da
       JOIN users u ON da.driver_id = u.id
       JOIN driver_profiles dp ON da.driver_id = dp.user_id
       WHERE dp.vehicle_type = $1 OR $1 = 'Any'`,
      [vehicle_type]
    );

    // Filter by radius using Haversine
    const nearbyDrivers = available.rows
      .map(driver => {
        const dist = haversineKm(
          parseFloat(pickup_lat), parseFloat(pickup_lng),
          parseFloat(driver.latitude), parseFloat(driver.longitude)
        );
        return { ...driver, distance_km: Math.round(dist * 10) / 10 };
      })
      .filter(d => d.distance_km <= radius)
      .sort((a, b) => a.distance_km - b.distance_km);

    res.json({ drivers: nearbyDrivers, radius_km: radius });
  } catch (err) {
    console.error('Search drivers error:', err);
    res.status(500).json({ error: 'Failed to search drivers.' });
  }
});

// POST /api/customer/book
router.post('/book', authMiddleware, customerOnly, async (req, res) => {
  const {
    driver_id,
    goods_height, goods_width, goods_length, goods_type, goods_type_custom,
    vehicle_type_requested,
    pickup_lat, pickup_lng, pickup_address,
    dropoff_lat, dropoff_lng, dropoff_address,
    distance_km
  } = req.body;

  if (!driver_id || !pickup_lat || !dropoff_lat) {
    return res.status(400).json({ error: 'Driver, pickup and dropoff are required.' });
  }

  try {
    // Get driver's cost per km
    const driverResult = await pool.query(
      'SELECT cost_per_km FROM driver_profiles WHERE user_id = $1',
      [driver_id]
    );
    if (driverResult.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found.' });
    }

    const costPerKm = parseFloat(driverResult.rows[0].cost_per_km);
    const dist = parseFloat(distance_km) || 10;

    // Simple surge: random between 1.0 and 1.5 (for demo)
    const surge = Math.round((1 + Math.random() * 0.5) * 10) / 10;
    const baseFare = 50;
    const totalFare = Math.round((baseFare + costPerKm * dist) * surge);

    const result = await pool.query(
      `INSERT INTO rides (
        customer_id, driver_id, status,
        goods_height, goods_width, goods_length, goods_type, goods_type_custom,
        vehicle_type_requested,
        pickup_lat, pickup_lng, pickup_address,
        dropoff_lat, dropoff_lng, dropoff_address,
        distance_km, base_fare, cost_per_km, surge_multiplier, total_fare, platform_fee
      ) VALUES ($1,$2,'pending',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
      RETURNING id`,
      [
        req.user.id, driver_id,
        goods_height, goods_width, goods_length, goods_type, goods_type_custom || null,
        vehicle_type_requested,
        pickup_lat, pickup_lng, pickup_address || '',
        dropoff_lat, dropoff_lng, dropoff_address || '',
        dist, baseFare, costPerKm, surge, totalFare, 10
      ]
    );

    const rideId = result.rows[0].id;
    res.status(201).json({
      message: 'Ride requested successfully!',
      ride_id: rideId,
      fare: {
        base_fare: baseFare,
        cost_per_km: costPerKm,
        distance_km: dist,
        surge_multiplier: surge,
        total_fare: totalFare,
        platform_fee: 10
      }
    });
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
});

// GET /api/customer/rides
router.get('/rides', authMiddleware, customerOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.name as driver_name, u.phone as driver_phone, u.rating as driver_rating,
              dp.vehicle_type, dp.primary_image as driver_image
       FROM rides r
       JOIN users u ON r.driver_id = u.id
       JOIN driver_profiles dp ON r.driver_id = dp.user_id
       WHERE r.customer_id = $1
       ORDER BY r.requested_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rides.' });
  }
});

// GET /api/customer/rides/:id
router.get('/rides/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, 
              cu.name as customer_name,
              du.name as driver_name, du.phone as driver_phone, du.rating as driver_rating,
              dp.vehicle_type, dp.primary_image as driver_image, dp.truck_model
       FROM rides r
       JOIN users cu ON r.customer_id = cu.id
       JOIN users du ON r.driver_id = du.id
       JOIN driver_profiles dp ON r.driver_id = dp.user_id
       WHERE r.id = $1 AND (r.customer_id = $2 OR r.driver_id = $2)`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Ride not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch ride.' });
  }
});

// POST /api/customer/rides/:id/rate
router.post('/rides/:id/rate', authMiddleware, async (req, res) => {
  const { rating, feedback } = req.body;

  if (!rating || rating < 1 || rating > 10) {
    return res.status(400).json({ error: 'Rating must be between 1 and 10.' });
  }

  try {
    const ride = await pool.query('SELECT * FROM rides WHERE id=$1', [req.params.id]);
    if (ride.rows.length === 0) return res.status(404).json({ error: 'Ride not found.' });
    if (ride.rows[0].status !== 'completed') return res.status(400).json({ error: 'Can only rate completed rides.' });

    const rideData = ride.rows[0];
    const isCustomer = rideData.customer_id === req.user.id;
    const ratedUser = isCustomer ? rideData.driver_id : rideData.customer_id;

    // Check if already rated
    const existing = await pool.query(
      'SELECT id FROM ratings WHERE ride_id=$1 AND rated_by=$2',
      [req.params.id, req.user.id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'You have already rated this ride.' });
    }

    await pool.query(
      'INSERT INTO ratings (ride_id, rated_by, rated_user, rating, feedback) VALUES ($1,$2,$3,$4,$5)',
      [req.params.id, req.user.id, ratedUser, rating, feedback || null]
    );

    // Update user's average rating
    await pool.query(
      `UPDATE users SET
        rating = ((rating * total_ratings) + $1) / (total_ratings + 1),
        total_ratings = total_ratings + 1
       WHERE id = $2`,
      [rating, ratedUser]
    );

    res.json({ message: 'Rating submitted!' });
  } catch (err) {
    console.error('Rating error:', err);
    res.status(500).json({ error: 'Failed to submit rating.' });
  }
});

module.exports = router;
