import { useEffect, useState } from "react";
import api from "../api/axios";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/bookings/me");
      setBookings(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?"))
      return;
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to cancel booking");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">My Bookings</h1>
      <p className="text-sm text-slate-500 mb-6">
        View your ticket history and manage upcoming reservations.
      </p>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-center text-slate-500 py-12">
          Loading your bookings...
        </p>
      ) : bookings.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <p className="text-slate-600 font-medium">
            You haven&apos;t booked any tickets yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const eventDate = b.event ? new Date(b.event.dateTime) : null;
            const canCancel =
              b.status === "confirmed" && eventDate && eventDate > new Date();

            return (
              <div
                key={b._id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <h2 className="text-lg font-bold text-slate-900">
                      {b.event ? b.event.name : "Event Unavailable"}
                    </h2>
                    <span
                      className={`text-xs font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                        b.status === "confirmed"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  {b.event && (
                    <p className="text-sm text-slate-600 mb-2">
                      {b.event.venue} • {eventDate.toLocaleString()}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    <span>
                      <strong className="text-slate-700">Tickets:</strong>{" "}
                      {b.tickets}
                    </span>
                    <span>
                      <strong className="text-slate-700">Total Paid:</strong> ₹
                      {b.totalPrice}
                    </span>
                    <span>
                      <strong className="text-slate-700">Booked On:</strong>{" "}
                      {new Date(b.bookedAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                {canCancel && (
                  <button
                    onClick={() => handleCancel(b._id)}
                    className="px-4 py-2 text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition self-start sm:self-center"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
