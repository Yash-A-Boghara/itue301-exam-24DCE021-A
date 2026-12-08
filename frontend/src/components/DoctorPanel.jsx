import { useEffect, useState } from 'react';
import api from '../services/api';
import AppointmentCard from './AppointmentCard';
import { NEXT_STATUS, getErrorMessage } from '../utils';

// Doctor-only screen: appointments of the logged-in doctor
function DoctorPanel() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/appointments/doctor')
      .then((res) => setAppointments(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Could not load appointments.')))
      .finally(() => setLoading(false));
  }, []);

  // Moves the appointment one step forward (booked -> checked-in -> ...)
  const advance = async (appointment) => {
    setError('');
    try {
      const res = await api.patch(`/appointments/${appointment._id}/status`, {
        status: NEXT_STATUS[appointment.status],
      });
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? { ...a, status: updated.status } : a))
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update status.'));
    }
  };

  return (
    <div className="page">
      <h2>Doctor Panel</h2>
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && !error && appointments.length === 0 && (
        <p className="muted">No appointments assigned.</p>
      )}
      <div className="grid">
        {appointments.map((a) => (
          <AppointmentCard
            key={a._id}
            appointmentNo={a.appointmentNo}
            doctorName={`Patient: ${a.patientName}`}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
          >
            {NEXT_STATUS[a.status] && (
              <button className="btn btn-primary" onClick={() => advance(a)}>
                Mark as {NEXT_STATUS[a.status]}
              </button>
            )}
          </AppointmentCard>
        ))}
      </div>
    </div>
  );
}

export default DoctorPanel;
