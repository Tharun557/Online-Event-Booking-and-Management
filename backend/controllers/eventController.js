import db from "../db.js";


//GET all events (supports search & approved filter)
export const getAllEvents = (req, res) => {
  const { search, approved } = req.query;

  let sql = "SELECT * FROM eventss";
  const params = [];

  if (search && approved === "true") {
    sql += " WHERE approved = TRUE AND (title LIKE ? OR location LIKE ? OR description LIKE ?)";
    const term = `%${search}%`;
    params.push(term, term, term);
  } else if (search) {
    sql += " WHERE title LIKE ? OR location LIKE ? OR description LIKE ?";
    const term = `%${search}%`;
    params.push(term, term, term);
  } else if (approved === "true") {
    sql += " WHERE approved = TRUE";
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error(" Error fetching events:", err);
      return res.status(500).json({ message: "Database Error" });
    }
    res.json(results);
  });
};


//GET event by ID
export const getEventById = (req, res) => {
  const { id } = req.params;
  db.query("SELECT * FROM eventss WHERE id = ?", [id], (err, rows) => {
    if (err) {
      console.error("Error fetching event:", err);
      return res.status(500).json({ success: false, message: "Database error" });
    }
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "Event not found" });
    res.json(rows[0]);
  });
};


//CREATE new event (for organizers)
export const createEvent = (req, res) => {
  const { title, date, location, description, total_seats, price, organizer_id } = req.body;
  const image_url = req.file ? `http://localhost:5000/uploads/${req.file.filename}` : null;

  if (!title || !date || !location || !description || !total_seats || !price || !organizer_id) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const sql = `
    INSERT INTO eventss (title, description, date, location, total_seats, available_seats, price, image_url, organizer_id, approved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE)
  `;

  db.query(
    sql,
    [title, description, date, location, total_seats, total_seats, price, image_url, organizer_id],
    (err) => {
      if (err) {
        console.error("Error inserting event:", err);
        return res.status(500).json({ message: "Database Error" });
      }
      res.json({ success: true, message: "Event created. Waiting for admin approval." });
    }
  );
};


//UPDATE Event (for organizers)
export const updateEvent = (req, res) => {
  const { id } = req.params;
  const { title, date, location, description, total_seats, price } = req.body;
  const image_url = req.file ? `http://localhost:5000/uploads/${req.file.filename}` : null;

  if (!title || !date || !location || !description || !total_seats || !price) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const sql = `
    UPDATE eventss 
    SET title=?, date=?, location=?, description=?, total_seats=?, price=?, image_url=COALESCE(?, image_url)
    WHERE id=?`;

  db.query(sql, [title, date, location, description, total_seats, price, image_url, id], (err, result) => {
    if (err) {
      console.error(" Error updating event:", err);
      return res.status(500).json({ message: "Database error" });
    }

    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Event not found" });

    res.json({ success: true, message: "Event updated successfully" });
  });
};


//APPROVE event (for admin)
export const approveEvent = (req, res) => {
  const { id } = req.params;

  db.query("UPDATE eventss SET approved = TRUE WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error("Error approving event:", err);
      return res.status(500).json({ message: "Database Error" });
    }
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Event not found" });

    res.json({ success: true, message: " Event approved successfully" });
  });
};


//  DELETE event
export const deleteEvent = (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM eventss WHERE id = ?";
  
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Error deleting event" });
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Event not found" });

    res.json({ success: true, message: "Event deleted successfully" });
  });
};
