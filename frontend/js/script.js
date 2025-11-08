//config
const API_BASE = "http://localhost:5000/api";

// Message Delete Functions 
function showFormMessage(formElement, message, type = "error") {
  // Remove existing message if any
  const existingMsg = formElement.querySelector('.form-message');
  if (existingMsg) {
    existingMsg.remove();
  }
  // Create message element
  const messageDiv = document.createElement('div');
  messageDiv.className = `form-message ${type}`;
  messageDiv.style.cssText = `
    padding: 10px;
    margin: 10px 0;
    border-radius: 4px;
    text-align: center;
    font-size: 14px;
  `;
  if (type === "success") {
    messageDiv.style.backgroundColor = "#d4edda";
    messageDiv.style.color = "#155724";
    messageDiv.style.border = "1px solid #c3e6cb";
  } else {
    messageDiv.style.backgroundColor = "#f8d7da";
    messageDiv.style.color = "#721c24";
    messageDiv.style.border = "1px solid #f5c6cb";
  }
  messageDiv.textContent = message;
  // Insert message at the top of the form
  formElement.insertBefore(messageDiv, formElement.firstChild);
  // Auto remove after 5 seconds for success messages
  if (type === "success") {
    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.remove();
      }
    }, 5000);
  }
}
//Page Load 
document.addEventListener("DOMContentLoaded", () => {
  const path = window.location.pathname;

  if (path.endsWith("index.html") || path === "/") loadEvents();
  else if (path.endsWith("event.html")) loadEventDetail();
  else if (path.endsWith("booking.html")) setupBookingForm();
  else if (path.endsWith("organizer.html")) {
    requireAuth("organizer");
    initOrganizerDashboard();
  } else if (path.endsWith("admin.html")) {
    requireAuth("admin");
    initAdminDashboard();
  } else if (path.endsWith("login.html")) setupLoginForm();
  else if (path.endsWith("register.html")) setupRegisterForm();

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);
});

//Fetch Helpers
async function getData(url) {
  const headers = buildHeaders();
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function postData(url = "", data = {}) {
  const headers = buildHeaders();
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function putData(url, data = {}) {
  const headers = buildHeaders();
  const res = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
function buildHeaders() {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("token");
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

//Auth Helpers
function requireAuth(roleNeeded) {
  const role = localStorage.getItem("userRole");
  if (!role || (roleNeeded && role !== roleNeeded)) {
    window.location.href = "login.html";
  }
}

function logout() {
  localStorage.clear();
  window.location.href = "index.html";
}
// HOME/INDEX PAGE(Show approved events with Sold-Out Check)
async function loadEvents(searchTerm = "") {
  try {
    let url = `${API_BASE}/events?approved=true`;
    if (searchTerm) {
      url += `&search=${encodeURIComponent(searchTerm)}`;
    }

    const events = await getData(url);
    const container = document.querySelector("#event-container");
    if (!container) return;

    if (!events.length) {
      container.innerHTML = `<p>No events found${searchTerm ? ` for "${searchTerm}"` : ""}.</p>`;
      return;
    }

    container.innerHTML = events
      .map((ev) => {
        const isSoldOut = ev.available_seats <= 0;
        return `
        <div class="event-card ${isSoldOut ? "sold-out" : ""}">
          <img src="${ev.image_url || 'images/default.jpeg'}" alt="${ev.title}" height="200" width="300" />
          <h3>${ev.title}</h3>
          <p>${ev.description}</p>
          <p><strong>Date:</strong> ${new Date(ev.date).toLocaleDateString()}</p>
          <p><strong>Location:</strong> ${ev.location}</p>
           <p><strong>Price:</strong> ₹${ev.price}</p>
          <p><strong>Seats:</strong> ${ev.available_seats}/${ev.total_seats}</p>
          ${isSoldOut
            ? `<div class="overlay"> No More Seats Available</div>`
            : `<button class="view-btn" onclick="viewDetails(${ev.id})">View Details</button>`
          }
        </div>`;
      })
      .join("");
  } catch (err) {
    console.error("Error loading events:", err);
  }
}

//  Triggered when user types or clicks Search
function searchEvents() {
  const searchInput = document.getElementById("search-input").value.trim();
  loadEvents(searchInput);
}

// If user clicks Book Now on index page, redirect to login
function goToLogin() {
  window.location.href = "login.html";
}

// ------------------ Navigate to Event Details ------------------
function viewDetails(eventId) {
  window.location.href = `event.html?id=${eventId}`;
}

// ------------------ Run on DOM Load ------------------
document.addEventListener("DOMContentLoaded", () => {
  if (
    window.location.pathname.endsWith("index.html") ||
    window.location.pathname.endsWith("home.html")
  ) {
    loadEvents();
  }
});

//EVENT DETAILS PAGE 
async function loadEventDetail() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const section = document.querySelector("#event-detail");

  if (!id) {
    section.innerHTML = "<p>Event not found.</p>";
    return;
  }

  try {
    const event = await getData(`${API_BASE}/events/${id}`);
    section.innerHTML = `
      <div class="event-card">
        <h2>${event.title}</h2>
        <p>${event.description}</p>
        <p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>
        <p><strong>Location:</strong> ${event.location}</p>
        <p><strong>Seats Available:</strong> ${event.available_seats}/${event.total_seats}</p>
        <p><strong>Price:</strong> ₹${event.price}</p>
        <button onclick="bookEvent(${event.id})">Book Now</button>
      </div>
    `;
  } catch (err) {
    console.error("Error loading event details:", err);
    section.innerHTML = "<p>Error loading event details.</p>";
  }
}

// ------------------ Book Event ------------------
function bookEvent(id) {
  localStorage.setItem("selectedEvent", id);
  window.location.href = "booking.html";
}

// ====== BOOKING PAGE ======
async function setupBookingForm() {
  const eventId = localStorage.getItem("selectedEvent");
  if (!eventId) return;

  const event = await getData(`${API_BASE}/events/${eventId}`);

  const eventDiv = document.getElementById("selected-event");
  const msg = document.getElementById("confirmation-message");
  const form = document.getElementById("booking-form");

  // Show event details including available seats
  eventDiv.innerHTML = `
<h3>${event.title}</h3>
<p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>
<p><strong>Location:</strong> ${event.location}</p>
<p><strong>Seats Available:</strong>
<span id="available-seats">${event.available_seats}</span> / ${event.total_seats}
</p>
<p><strong>Price per Ticket:</strong> ₹${event.price}</p>
`;

  //  Disable form if no seats left
  if (event.available_seats <= 0) {
    msg.innerText = " No seats available for this event.";
    form.querySelector("button[type='submit']").disabled = true;
    return;
  }

  //  Allow booking if seats are available
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      name: document.getElementById("user-name").value,
      email: document.getElementById("user-email").value,
      numTickets: parseInt(document.getElementById("num-tickets").value),
      userId: localStorage.getItem("userId"),
      eventId,
    };
    if (!data.userId) {
      showFormMessage(form, "You need to log in before booking.", "error");
      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
      return;
    }
    // Check if requested tickets exceed available seats
    if (data.numTickets > event.available_seats) {
      msg.innerText = " Not enough seats available. Please choose fewer tickets.";
      return;
    }

    try {
      const res = await postData(`${API_BASE}/bookings`, data);

      if (res && res.success) {
        msg.innerText = ` Booking confirmed! Ticket ID: ${res.ticketId}.
Thank you, ${data.name}! Your booking for ${data.numTickets} ticket(s) has been confirmed.
you will receive a confirmation email at ${data.email}.
you had to pay ₹${data.numTickets * event.price}. at the venue.`;

        // Decrease available seats on screen
        const newSeats = event.available_seats - data.numTickets;
        document.getElementById("available-seats").innerText = newSeats;

        e.target.reset();
        setTimeout(() => {
          window.location.href = "home.html";
        }, 2500);
      } else {
        msg.innerText = ` ${res.message || "Booking failed"}`;
      }
    } catch (err) {
      msg.innerText = ` Booking failed: ${err.message}`;
    }
  });
}

// ORGANIZER DASHBOARD 
function initOrganizerDashboard() {
  const form = document.getElementById("add-event-form");
  const container = document.getElementById("my-events-container");

  // Track event being edited
  let editingEventId = null;

  //  Add or Update Event
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("title", document.getElementById("event-title").value);
    formData.append("date", document.getElementById("event-date").value);
    formData.append("location", document.getElementById("event-location").value);
    formData.append("description", document.getElementById("event-description").value);
    formData.append("total_seats", document.getElementById("event-seats").value);
    formData.append("price", document.getElementById("event-price").value);
    formData.append("organizer_id", localStorage.getItem("userId"));

    const fileInput = document.getElementById("event-image");
    if (fileInput.files.length > 0) {
      formData.append("event-image", fileInput.files[0]);
    }

    try {
      let res;
      if (editingEventId) {
        //  Update existing event
        res = await fetch(`${API_BASE}/events/${editingEventId}`, {
          method: "PUT",
          body: formData,
        }).then((r) => r.json());

        showFormMessage(form, res.message || "Event updated successfully!", "success");
        editingEventId = null;
        form.querySelector("button[type='submit']").textContent = "Add Event";
      } else {
        //  Create new event
        res = await fetch(`${API_BASE}/events`, {
          method: "POST",
          body: formData,
        }).then((r) => r.json());

        showFormMessage(form, res.message || "Event added successfully!", "success");
      }

      form.reset();
      loadMyEvents();
      fetchBookingSummary();
    } catch (err) {
      console.error("Error saving event:", err);
      showFormMessage(form, "Error saving event", "error");
    }
  });

  //  Load organizer's own events
  async function loadMyEvents() {
    try {
      const events = await getData(`${API_BASE}/events`);
      const organizerId = localStorage.getItem("userId");
      const myEvents = events.filter((ev) => ev.organizer_id == organizerId);

      container.innerHTML = myEvents.length
        ? myEvents
          .map(
            (ev) => `
        <div class="my-event-card">
          <img src="${ev.image_url || 'images/default.jpeg'}" alt="${ev.title}" height="200" width="300" />
          <h4>${ev.title}</h4>
          <p>${new Date(ev.date).toLocaleString()}</p>
          <p>${ev.location}</p>
          <p>Price: ₹${ev.price}</p>
          <p>Status: ${ev.approved ? "✅ Approved" : "⏳ Pending"}</p>

          <!--  Edit &  Delete Buttons -->
          <button class="edit-btn" onclick="editEvent(${ev.id})">Edit</button>
          <button class="delete-btn" onclick="deleteMyEvent(${ev.id})">Delete</button>
        </div>`
          )
          .join("")
        : "<p>No events created yet.</p>";
         fetchBookingSummary();
         
    } catch (err) {
      console.error("Error loading my events:", err);
    }
  }

  loadMyEvents();

  //  Edit event handler
  window.editEvent = async function (id) {
    try {
      const ev = await getData(`${API_BASE}/events/${id}`);

      // Populate form fields
      document.getElementById("event-title").value = ev.title;
      document.getElementById("event-date").value = ev.date.split("T")[0];
      document.getElementById("event-location").value = ev.location;
      document.getElementById("event-description").value = ev.description;
      document.getElementById("event-seats").value = ev.total_seats;
      document.getElementById("event-price").value = ev.price;

      // Scroll up to form and update button text
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.querySelector("#add-event-form button[type='submit']").textContent =
        "Update Event";

      editingEventId = id;
    } catch (err) {
      console.error("Error fetching event for edit:", err);
    }
  };

  //  Delete event handler
  window.deleteMyEvent = async function (id) {
    const confirmDelete = confirm("Are you sure you want to delete this event?");
    if (!confirmDelete) return;

    try {
      const res = await fetch(`${API_BASE}/events/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();

      if (res.ok && data.success) {
        showFormMessage(form, " Event deleted successfully!", "success");
        loadMyEvents();
      } else {
        showFormMessage(form, ` Failed to delete event: ${data.message || "Unknown error"}`, "error");
      }
    } catch (err) {
      console.error("Error deleting event:", err);
      showFormMessage(form, " Error deleting event", "error");
    }
  };
}

// ADMIN DASHBOARD 
async function initAdminDashboard() {
  const eventsTable = document.querySelector("#admin-events-table tbody");
  const bookingsTable = document.querySelector("#admin-bookings-table tbody");
  const usersTable = document.querySelector("#admin-users-table tbody");
  const organizersTable = document.querySelector("#admin-organizers-table tbody");

  const events = await getData(`${API_BASE}/events`);
  const bookings = await getData(`${API_BASE}/bookings`);
  const users = await getData(`${API_BASE}/users`);

  const normalusers = users.filter(user => user.role === 'user');
  const organizers = users.filter(user => user.role === 'organizer');
  // Render Users
  usersTable.innerHTML = normalusers
    .map(
      (user) => `
    <tr>
      <td>${user.id}</td>
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td>${user.role}</td>
      <td>
   <button onclick="deleteUser(${user.id})">Delete</button>
    </td>
    </tr>`
    )
    .join("");

 // Render Organizers
  organizersTable.innerHTML = organizers
    .map(
      (org) => `
    <tr>
      <td>${org.id}</td>
      <td>${org.name}</td>
      <td>${org.email}</td>
      <td>
        <button onclick="deleteUser(${org.id})">Delete</button>
      </td>
    </tr>`
    )
    .join("");
 
  // Render Events
  eventsTable.innerHTML = events
    .map(
      (ev) => `
    <tr class="${ev.approved ? "approved-row" : "pending-row"}">
      <td>${ev.id}</td>
      <td>${ev.title}</td>
      <td>${ev.date}</td>
      <td>${ev.location}</td>
      <td>${ev.total_seats}</td>
      <td>${ev.approved ? "✅ Approved" : "⏳ Pending"}</td>
      <td>
        ${ev.approved
          ? "-"
          : `
              <button onclick="approveEvent(${ev.id}, this)">Approve</button>
              <button onclick="rejectEvent(${ev.id}, this)">Reject</button>
            `
        }
      </td>
      <td>
        <button class="delete-btn" onclick="deleteEvent(${ev.id}, this)"> Delete</button>
      </td>
    </tr>`
    )
    .join("");

  // Render Bookings
  bookingsTable.innerHTML = bookings
    .map(
      (b) => `
    <tr>
      <td>${b.ticketId}</td>
      <td>${b.name}</td>
      <td>${b.email}</td>
      <td>${b.eventTitle}</td>
      <td>${b.numTickets}</td>
    </tr>`
    )
    .join("");
}
//Function to delete user(admin)
async function deleteUser(id) {
  if (!confirm("Are you sure you want to delete this user?")) return;
  await fetch(`${API_BASE}/users/${id}`, { method: "DELETE" });
  initAdminDashboard(); // refresh table
}

//  Function to reject event
async function rejectEvent(eventId, btn) {
  const confirmed = confirm("Are you sure you want to reject this event?");
  if (!confirmed) return;

  try {
    const res = await fetch(`${API_BASE}/events/${eventId}`);

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }

    const data = await res.json();
    // Show success message in admin dashboard
    const adminForm = document.querySelector("#admin-events-table");
    if (adminForm) {
      showFormMessage(adminForm.parentElement, data.message, "success");
    }
    btn.closest("tr").remove(); // Remove row from table
  } catch (error) {
    console.error("Reject Event Error:", error);
    const adminForm = document.querySelector("#admin-events-table");
    if (adminForm) {
      showFormMessage(adminForm.parentElement, error.message, "error");
    }
  }
}

// ====== APPROVE EVENT ======
async function approveEvent(id, button) {
  try {
    const res = await putData(`${API_BASE}/events/${id}/approve`);
    if (res.success) {
      const adminForm = document.querySelector("#admin-events-table");
      if (adminForm) {
        showFormMessage(adminForm.parentElement, " Event Approved!", "success");
      }
      const row = button.closest("tr");
      row.classList.remove("pending-row");
      row.classList.add("approved-row");
      row.cells[5].innerText = " Approved";
      row.cells[6].innerText = "-";
    } else {
      const adminForm = document.querySelector("#admin-events-table");
      if (adminForm) {
        showFormMessage(adminForm.parentElement, res.message || "Approval failed!", "error");
      }
    }
  } catch (err) {
    console.error("Error approving event:", err);
    const adminForm = document.querySelector("#admin-events-table");
    if (adminForm) {
      showFormMessage(adminForm.parentElement, "Error approving event", "error");
    }
  }
}

//  DELETE EVENT(ADMIN)
async function deleteEvent(id, button) {
  const confirmDelete = confirm("🗑 Are you sure you want to delete this event?");
  if (!confirmDelete) return;

  try {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" }
    });

    const data = await res.json();

    if (res.ok && data.success) {
      const adminForm = document.querySelector("#admin-events-table");
      if (adminForm) {
        showFormMessage(adminForm.parentElement, " Event deleted successfully!", "success");
      }
      // remove the deleted row instantly
      const row = button.closest("tr");
      row.remove();
    } else {
      const adminForm = document.querySelector("#admin-events-table");
      if (adminForm) {
        showFormMessage(adminForm.parentElement, ` Failed to delete event: ${data.message || "Unknown error"}`, "error");
      }
    }
  } catch (err) {
    console.error("Error deleting event:", err);
    const adminForm = document.querySelector("#admin-events-table");
    if (adminForm) {
      showFormMessage(adminForm.parentElement, " Error deleting event. Please try again later.", "error");
    }
  }
}

// ==LOGIN==
function setupLoginForm() {
  const form = document.querySelector("#login-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      email: document.getElementById("login-email").value.trim(),
      password: document.getElementById("login-password").value.trim(),
    };

    try {
      const res = await postData(`${API_BASE}/users/login`, data);

      if (res.success) {
        showFormMessage(form, res.message, "success");
        localStorage.setItem("token", res.token);
        localStorage.setItem("userRole", res.user.role);
        localStorage.setItem("userName", res.user.name);
        localStorage.setItem("userId", res.user.id);

        setTimeout(() => {
          if (res.user.role === "admin") window.location.href = "admin.html";
          else if (res.user.role === "organizer") window.location.href = "organizer.html";
          else window.location.href = "home.html";
        }, 1500);
      } else {
        showFormMessage(form, res.message, "error");
      }
    } catch (err) {
      console.error("Login failed:", err);
      showFormMessage(form, "Login failed: Invalid credentials", "error");
    }
  });
}

// ==REGISTER==
function setupRegisterForm() {
  const form = document.querySelector("#register-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const user = {
      name: document.getElementById("reg-name").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      password: document.getElementById("reg-password").value.trim(),
      role: document.getElementById("reg-role").value,
    };

    try {
      const res = await postData(`${API_BASE}/users/register`, user);

      if (res.success) {
        showFormMessage(form, res.message, "success");
        setTimeout(() => {
          window.location.href = "login.html";
        }, 1500);
      } else {
        showFormMessage(form, res.message, "error");
      }
    } catch (err) {
      console.error("Registration failed:", err);
      showFormMessage(form, "Registration failed: " + err.message, "error");
    }
  });
}

// ---------------- LOAD USER BOOKINGS ----------------
async function loadUserBookings() {
  const userId = localStorage.getItem("userId"); //  Grab user ID correctly

  if (!userId) {
    console.error("User not logged in. Redirecting...");
    return window.location.href = "login.html";
  }

  try {
    const res = await fetch(`${API_BASE}/bookings/user/${userId}`);
    const data = await res.json();
    console.log(data);
   console.log(userId)
    // Summary Data
    document.getElementById("totalBookings").innerText = data.length;
    let totalTickets = data.reduce((sum, b) => sum + b.numTickets, 0);
    let totalSpent = data.reduce((sum, b) => sum + b.numTickets * b.ticketPrice, 0);

    document.getElementById("totalTickets").innerText = totalTickets;
    document.getElementById("totalSpent").innerText = `₹${totalSpent}`;

    // Render Booking Cards
    const container = document.getElementById("bookingsContainer");
    container.innerHTML = "";

    data.forEach(booking => {
      container.innerHTML += `
        <div class="booking-card">
          <h3>${booking.eventTitle}</h3>
          <p><strong>Date:</strong> ${new Date(booking.eventDate).toLocaleDateString()}</p>
          <p><strong>Tickets:</strong> ${booking.numTickets}</p>
          <p><strong>Total:</strong> ₹${booking.numTickets * booking.ticketPrice }</p>
          <span class="status-badge status-${(booking.status || 'Confirmed').toLowerCase()}">
  ${booking.status || 'Confirmed'}
</span><br><br>

          <button onclick="showTicketModal('${booking.ticketId }')">Show Ticket</button>

        </div>
      `;
    });

  } catch (err) {
    console.error("Error loading bookings", err);
  }
}
async function fetchBookingSummary() {
  const userId = localStorage.getItem("userId");
  if (!userId) return;

  try {
  const events = await getData(`${API_BASE}/events`);
  const organizerId = localStorage.getItem("userId");
  const myEvents = events.filter((ev) => ev.organizer_id == organizerId);
  console.log(myEvents);
  console.log(
  document.getElementById("totalEvents"),
  document.getElementById("totalTicketssold"),
  document.getElementById("bookingper")
);
const totalTicketsSold = myEvents.reduce((sum, ev) => sum + (ev.total_seats - ev.available_seats), 0);
const totalSeats = myEvents.reduce((sum, ev) => sum + ev.total_seats, 0);



    // Update the summary cards with fetched data
    document.getElementById("totalEvents").innerText = myEvents.length ;
    document.getElementById("totalTicketssold").innerText = totalTicketsSold ;
   document.getElementById("bookingper").innerText = totalSeats
  ? `${((totalTicketsSold / totalSeats) * 100).toFixed(2)}%`
  : "0%";

    document.addEventListener("DOMContentLoaded", fetchBookingSummary);


  } catch (err) {
    console.error("Error fetching booking summary", err);
  }
}

// ---------------- VIEW TICKET MODAL ----------------
let selectedTicket = null;

async function showTicketModal(id) {
  try {
    const res = await fetch(`${API_BASE}/bookings/ticket/${id}`);
    const data = await res.json();
    selectedTicket = data;
    console.log(data);
    console.log(id);

    document.getElementById("ticketDetails").innerHTML = `
  <h2>${data.eventTitle || data.eventName || "Event Name Not Available"}</h2>
  <p><strong>Ticket ID:</strong> ${data.ticketId}</p>
  <p><strong>Date:</strong> ${new Date(data.eventDate || data.date).toLocaleString()}</p>
  <p><strong>Venue:</strong> ${data.eventLocation || data.location || "Venue not specified"}</p>
  <p><strong>Tickets:</strong> ${data.numTickets}</p>
  <p><strong>Had to Pay:</strong> ₹${(data.ticketPrice || data.price || data.totalAmount / data.numTickets) * data.numTickets}</p>
  <p><strong>Status:</strong> ${data.status || "Confirmed"}</p>
`;


    document.getElementById("ticketModal").style.display = "flex";
  } catch (err) {
    console.error("Error fetching ticket", err);
  }
}

function closeTicketModal() {
  document.getElementById("ticketModal").style.display = "none";
}

// ---------------- DOWNLOAD TICKET PDF ----------------
function downloadTicketPDF() {
  if (!selectedTicket) return;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Event Ticket", 20, 20);

  doc.setFontSize(12);
  doc.text(`Event: ${selectedTicket.eventTitle}`, 20, 40);
  doc.text(`Ticket ID: ${selectedTicket.ticketId}`, 20, 50);
  doc.text(`Date: ${selectedTicket.eventDate}`, 20, 60);
  doc.text(`Venue: ${selectedTicket.eventLocation}`, 20, 70);
  doc.text(`Tickets: ${selectedTicket.numTickets}`, 20, 80);
  doc.text(`Amount Paid: ₹${selectedTicket.ticketPrice * selectedTicket.numTickets}`, 20, 90);
  // doc.text(`Status: ${selectedTicket.status}`, 20, 100);

  doc.save(`ticket_${selectedTicket.ticketId}.pdf`);
}
