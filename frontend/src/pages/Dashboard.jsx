import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const emptyEventForm = {
  eventCode: "",
  name: "",
  venue: "",
  category: "concert",
  dateTime: "",
  ticketPrice: "",
  seatsAvailable: "",
};

const toLocalInput = (isoString) => {
  if (!isoString) return "";
  const d = new Date(isoString);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

export default function Dashboard() {
  const { isAdmin } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  // Search & Filter state
  const [filters, setFilters] = useState({
    name: "",
    venue: "",
    category: "",
    startDate: "",
    endDate: "",
    minPrice: "",
    maxPrice: "",
  });

  // Booking modal state
  const [bookingEvent, setBookingEvent] = useState(null);
  const [ticketCount, setTicketCount] = useState(1);

  // Admin Event modal (Create / Edit)
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEventForm);

  // Admin Add Seats modal
  const [seatEvent, setSeatEvent] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState(10);

  const notify = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: "", message: "" }), 4000);
  };

  const fetchEvents = async (activeFilters = filters) => {
    setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(activeFilters).filter(([, val]) => val !== ""),
      );
      const endpoint =
        Object.keys(params).length > 0 ? "/events/search" : "/events";
      const { data } = await api.get(endpoint, { params });
      setEvents(data);
    } catch (err) {
      notify("error", err.response?.data?.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleResetFilters = () => {
    const cleared = {
      name: "",
      venue: "",
      category: "",
      startDate: "",
      endDate: "",
      minPrice: "",
      maxPrice: "",
    };
    setFilters(cleared);
    fetchEvents(cleared);
  };

  // Book Tickets
  const handleBookSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/events/${bookingEvent._id}/book`, {
        tickets: Number(ticketCount),
      });
      notify(
        "success",
        `Successfully booked ${ticketCount} ticket(s) for ${bookingEvent.name}!`,
      );
      setBookingEvent(null);
      setTicketCount(1);
      fetchEvents();
    } catch (err) {
      notify("error", err.response?.data?.message || "Booking failed");
    }
  };

  // Admin Create / Update Event
  const openCreateModal = () => {
    setEditingId(null);
    setEventForm(emptyEventForm);
    setShowEventModal(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setEventForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTime: toLocalInput(ev.dateTime),
      ticketPrice: ev.ticketPrice,
      seatsAvailable: ev.seatsAvailable,
    });
    setShowEventModal(true);
  };

  const handleEventSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...eventForm,
      dateTime: new Date(eventForm.dateTime).toISOString(),
      ticketPrice: Number(eventForm.ticketPrice),
      seatsAvailable: Number(eventForm.seatsAvailable),
    };
    try {
      if (editingId) {
        await api.put(`/events/${editingId}`, payload);
        notify("success", "Event updated successfully");
      } else {
        await api.post("/events", payload);
        notify("success", "Event created successfully");
      }
      setShowEventModal(false);
      fetchEvents();
    } catch (err) {
      notify("error", err.response?.data?.message || "Failed to save event");
    }
  };

  const handleDeleteEvent = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await api.delete(`/events/${id}`);
      notify("success", "Event deleted");
      fetchEvents();
    } catch (err) {
      notify("error", err.response?.data?.message || "Failed to delete event");
    }
  };

  const handleAddSeats = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/events/${seatEvent._id}/add-seats`, {
        seats: Number(seatsToAdd),
      });
      notify("success", `Added ${seatsToAdd} seats to ${seatEvent.name}`);
      setSeatEvent(null);
      setSeatsToAdd(10);
      fetchEvents();
    } catch (err) {
      notify("error", err.response?.data?.message || "Failed to add seats");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
          <p className="text-sm text-slate-500">
            Discover concerts, conferences, sports, and theatre near you.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm transition"
          >
            + Add New Event
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          className={`mb-6 p-4 rounded-xl border text-sm font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Search & Filter Form */}
      <form
        onSubmit={handleSearch}
        className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <input
          type="text"
          placeholder="Search event name..."
          value={filters.name}
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          type="text"
          placeholder="Filter by venue..."
          value={filters.venue}
          onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
          className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="">All Categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
          <option value="other">Other</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min $"
            value={filters.minPrice}
            onChange={(e) =>
              setFilters({ ...filters, minPrice: e.target.value })
            }
            className="w-1/2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="Max $"
            value={filters.maxPrice}
            onChange={(e) =>
              setFilters({ ...filters, maxPrice: e.target.value })
            }
            className="w-1/2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters({ ...filters, startDate: e.target.value })
            }
            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) =>
              setFilters({ ...filters, endDate: e.target.value })
            }
            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div className="sm:col-span-2 flex items-end gap-3">
          <button
            type="submit"
            className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition"
          >
            Search Events
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition"
          >
            Reset
          </button>
        </div>
      </form>

      {/* Event Cards Grid */}
      {loading ? (
        <p className="text-center text-slate-500 py-12">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="text-center bg-white p-12 rounded-2xl border border-slate-200">
          <p className="text-slate-600 font-medium">
            No events found matching your criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => {
            const hasStarted = new Date(ev.dateTime) <= new Date();
            const isSoldOut = ev.seatsAvailable <= 0;
            const isDisabled = hasStarted || isSoldOut;

            return (
              <div
                key={ev._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      {ev.category}
                    </span>
                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {ev.eventCode}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 mb-1">
                    {ev.name}
                  </h2>
                  <p className="text-sm text-slate-600 mb-4">{ev.venue}</p>

                  <div className="space-y-1.5 text-sm text-slate-600 border-t border-slate-100 pt-3 mb-5">
                    <p>
                      <span className="font-medium text-slate-800">Date:</span>{" "}
                      {new Date(ev.dateTime).toLocaleString()}
                    </p>
                    <p>
                      <span className="font-medium text-slate-800">Price:</span>{" "}
                      ${ev.ticketPrice} / ticket
                    </p>
                    <p>
                      <span className="font-medium text-slate-800">
                        Seats Left:
                      </span>{" "}
                      <span
                        className={
                          isSoldOut
                            ? "text-rose-600 font-semibold"
                            : "text-emerald-600 font-semibold"
                        }
                      >
                        {ev.seatsAvailable}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    disabled={isDisabled}
                    onClick={() => {
                      setBookingEvent(ev);
                      setTicketCount(1);
                    }}
                    className={`w-full py-2.5 rounded-lg text-sm font-semibold transition ${
                      isDisabled
                        ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white"
                    }`}
                  >
                    {hasStarted
                      ? "Event Started"
                      : isSoldOut
                        ? "Sold Out"
                        : "Book Tickets"}
                  </button>

                  {isAdmin && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => {
                          setSeatEvent(ev);
                          setSeatsToAdd(10);
                        }}
                        className="py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-md"
                      >
                        + Seats
                      </button>
                      <button
                        onClick={() => openEditModal(ev)}
                        className="py-1.5 text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-md"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteEvent(ev._id, ev.name)}
                        className="py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-md"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {bookingEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Book Tickets
            </h3>
            <p className="text-sm text-slate-600 mb-4">{bookingEvent.name}</p>

            <form onSubmit={handleBookSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Number of Tickets (Max {bookingEvent.seatsAvailable})
                </label>
                <input
                  type="number"
                  min={1}
                  max={bookingEvent.seatsAvailable}
                  required
                  value={ticketCount}
                  onChange={(e) => setTicketCount(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-lg flex justify-between text-sm font-semibold">
                <span>Total Price:</span>
                <span className="text-indigo-600">
                  ${bookingEvent.ticketPrice * Number(ticketCount || 0)}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingEvent(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Create/Edit Event Modal */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              {editingId ? "Edit Event" : "Create New Event"}
            </h3>
            <form onSubmit={handleEventSave} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Event Code
                  </label>
                  <input
                    type="text"
                    required
                    value={eventForm.eventCode}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, eventCode: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                    placeholder="CONF2026"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={eventForm.category}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Event Name
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.name}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Venue
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.venue}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, venue: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={eventForm.dateTime}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, dateTime: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ticket Price ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={eventForm.ticketPrice}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        ticketPrice: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Seats Available
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={eventForm.seatsAvailable}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        seatsAvailable: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  {editingId ? "Save Changes" : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add Seats Modal */}
      {seatEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add Seats</h3>
            <p className="text-sm text-slate-600 mb-4">
              {seatEvent.name} (Currently {seatEvent.seatsAvailable} available)
            </p>
            <form onSubmit={handleAddSeats} className="space-y-4">
              <input
                type="number"
                min="1"
                required
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSeatEvent(null)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
