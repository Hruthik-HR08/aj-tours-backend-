// server.js
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// POST /api/bookings - Create booking
app.post("/api/bookings", async (req, res) => {
  try {
    const { name, phone, pickup, dropLocation, tripDate, tripTime, tripType } = req.body;
    
    const [result] = await pool.execute(
      `INSERT INTO bookings (name, phone, pickup, drop_location, trip_date, trip_time, trip_type, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [name, phone, pickup, dropLocation, tripDate, tripTime, tripType]
    );
    
    res.json({
      message: "Booking saved to database",
      bookingId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

// GET /api/bookings - List all bookings
app.get("/api/bookings", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT 
         id,
         name,
         phone,
         pickup,
         drop_location AS dropLocation,
         trip_date     AS tripDate,
         trip_time     AS tripTime,
         trip_type     AS tripType,
         status,
         created_at    AS createdAt
       FROM bookings
       ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});


// DELETE /api/bookings/:id - Delete a booking (ADMIN ONLY)
app.delete("/api/bookings/:id", async (req, res) => {
  try {
    const bookingId = req.params.id;

    const [result] = await pool.execute(
      "DELETE FROM bookings WHERE id = ?",
      [bookingId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({
      message: `Booking ${bookingId} deleted successfully`
    });
  } catch (error) {
    console.error("Error deleting booking:", error);
    res.status(500).json({ error: "Database error" });
  }
});


// NEW: PATCH /api/bookings/:id - Update booking status (ADMIN ONLY)
app.patch("/api/bookings/:id", async (req, res) => {
  try {
    const bookingId = req.params.id;
    const { status } = req.body;
    
    // Validate status is one of allowed values
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status. Must be: pending, confirmed, completed, or cancelled" });
    }
    
    const [result] = await pool.execute(
      `UPDATE bookings SET status = ? WHERE id = ?`,
      [status, bookingId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Booking not found" });
    }
    
    res.json({ 
      message: `Booking ${bookingId} status updated to ${status}`,
      updatedStatus: status 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`AJ Tours API running on port ${PORT}`);
});
