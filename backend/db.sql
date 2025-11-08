
CREATE DATABASE event_management;
USE event_management;
CREATE TABLE users (
 id INT AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 email VARCHAR(100) UNIQUE NOT NULL,
 password VARCHAR(255) NOT NULL,
 role ENUM('admin', 'organizer', 'user') DEFAULT 'user',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO users (name, email, password, role)
VALUES 
('Admin', 'admin@gmail.com', 'admin123', 'admin'),
('John Organizer', 'john@events.com', 'organizer123', 'organizer'),
('Alice User', 'alice@gmail.com', 'user123', 'user');

CREATE TABLE eventss (
 id INT AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(255) NOT NULL,
 description TEXT,
 date DATE NOT NULL,
 location VARCHAR(100) NOT NULL,
 total_seats INT NOT NULL,
 available_seats INT NOT NULL,
 organizer_id INT NOT NULL,
 approved BOOLEAN DEFAULT FALSE,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE CASCADE
);

INSERT INTO eventss (title, description, date, location, total_seats, available_seats, organizer_id, approved)
VALUES 
('Music Fest 2025', 'A grand music festival in Mumbai.', '2025-06-10', 'Mumbai', 100, 100, 2, TRUE),
('Tech Conference', 'Annual technology summit.', '2025-07-15', 'Bangalore', 150, 150, 2, TRUE);

CREATE TABLE bookings (
 id INT AUTO_INCREMENT PRIMARY KEY,
 user_id INT NOT NULL,
 event_id INT NOT NULL,
 seats_booked INT NOT NULL,
 ticket_id VARCHAR(50) UNIQUE NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

select *from users;
select *from eventss;
select *from bookings;


UPDATE users 
SET password = '$2a$10$UgAq/z.RKZvnJPQoxBqj5.gmBz5gDWmKoWjm7t3OwZzK/O4a70A3u' 
WHERE email = 'admin@gmail.com';

ALTER TABLE bookings DROP FOREIGN KEY bookings_ibfk_2;

ALTER TABLE bookings
ADD CONSTRAINT bookings_ibfk_2 FOREIGN KEY (event_id)
REFERENCES eventss(id) ON DELETE CASCADE;

-- Add price and image field to eventss
ALTER TABLE eventss
ADD COLUMN price DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN image_url VARCHAR(255) DEFAULT NULL;

-- Add status field to bookings
ALTER TABLE bookings
ADD COLUMN status ENUM('Booked', 'Cancelled') DEFAULT 'Booked';