import { useEffect, useState } from 'react';
import api from '../services/api';
import AppointmentCard from '../components/AppointmentCard';
import { STATUSES, VISIT_TYPES, getErrorMessage } from '../utils';

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitFilter, setVisitFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/appointments/my')
      .then((res) => setAppointments(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Could not load appointments.')))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (appointmentNo) => {
    try {
      await api.patch(`/appointments/${appointmentNo}/cancel`);
      setAppointments((prev) =>
        prev.map((a) =>
          a.appointmentNo === appointmentNo ? { ...a, status: 'cancelled' } : a
        )
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Could not cancel appointment.'));
    }
  };

  const filtered = appointments.filter(
    (a) =>
      (statusFilter === 'all' || a.status === statusFilter) &&
      (visitFilter === 'all' || a.visitType === visitFilter)
  );

  return (
    <div className="page">
      <h2>My Appointments</h2>

      <div className="filters">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={visitFilter}
          onChange={(e) => setVisitFilter(e.target.value)}
          aria-label="Filter by visit type"
        >
          <option value="all">All visit types</option>
          {VISIT_TYPES.map((v) => (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="muted">No appointments found.</p>
      )}

      <div className="grid">
        {filtered.map((a) => (
          <AppointmentCard
            key={a.appointmentNo}
            appointmentNo={a.appointmentNo}
            doctorName={a.doctorName}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}

export default MyAppointmentsPage;
