import db from "../db.js";

//CREATE BOOKING
export const createBooking = (req, res) => {
  const { eventId, userId, numTickets } = req.body; 

  if (!userId) {
    return res.status(400).json({ message: "User ID missing. Please log in before booking." });
  }

  db.query("SELECT * FROM eventss WHERE id = ?", [eventId], (err, results) => {
    if (err || results.length === 0)
      return res.status(404).json({ message: "Event not found" });

    const event = results[0];
    if (event.available_seats < numTickets)
      return res.status(400).json({ message: "Not enough seats" });

    const ticketId = `TKT${eventId}${Date.now()}`;
    db.query(
      "INSERT INTO bookings (user_id, event_id, seats_booked, ticket_id) VALUES (?, ?, ?, ?)",
      [userId, eventId, numTickets, ticketId], //use real userId
      (err) => {
        if (err) return res.status(500).json({ message: "Booking failed" });

        db.query(
          "UPDATE eventss SET available_seats = available_seats - ? WHERE id = ?",
          [numTickets, eventId]
        );
        res.json({ success: true, message: " Booking successful", ticketId });
      }
    );
  });
};


//GET ALL BOOKINGS (for admin) 
export const getAllBookings = (req, res) => {
  const sql = `
    SELECT 
      b.id,
      b.ticket_id AS ticketId,
      u.name,
      u.email,
      e.title AS eventTitle,
      b.seats_booked AS numTickets
    FROM bookings b
    JOIN users u ON b.user_id = u.id
    JOIN eventss e ON b.event_id = e.id
    ORDER BY b.created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching bookings:", err);
      return res.status(500).json({ message: "Database error" });
    }
    res.json(results);
  });
};

// GET bookings for a specific user
export const getUserBookings = (req, res) => {
  const { userId } = req.params;

  const sql = `
    SELECT 
      b.id,
      b.ticket_id AS ticketId,
      b.seats_booked AS numTickets,
      b.created_at AS bookedOn,
      e.title AS eventTitle,
      e.date AS eventDate,
      e.price AS ticketPrice,
      e.location
    FROM bookings b
    JOIN eventss e ON b.event_id = e.id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
  `;

  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ message: "Database Error" });
    res.json(results);
  });
};


// GET ticket details by ticketId
export const getTicketById = (req, res) => {
  const { ticketId } = req.params;

  const sql = `
    SELECT 
      b.ticket_id AS ticketId,
      b.seats_booked AS numTickets,
      b.created_at AS bookedOn,
      e.title AS eventTitle,
      e.date AS eventDate,
      e.price AS ticketPrice,
      e.location
    FROM bookings b
    JOIN eventss e ON b.event_id = e.id
    WHERE b.ticket_id = ?
  `;

  db.query(sql, [ticketId], (err, results) => {
    if (err) return res.status(500).json({ message: "Database Error" });
    if (results.length === 0)
      return res.status(404).json({ message: "Ticket not found" });
    res.json(results[0]);
  });
};


export const getBookingsByUser = (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      b.id AS bookingId,
      b.ticket_id AS ticketId,
      b.seats_booked AS ticketCount,
      e.title AS eventName,
      e.date AS eventDate,
      e.location AS eventLocation,
      e.price AS ticketPrice,
      (b.seats_booked * e.price) AS totalAmount,
      'Confirmed' AS status
    FROM bookings b
    JOIN eventss e ON b.event_id = e.id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("Error fetching user bookings:", err);
      return res.status(500).json({ message: "Database error" });
    }

    res.json(results);
  });
};

