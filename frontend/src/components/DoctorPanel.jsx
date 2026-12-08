import { useEffect, useState } from 'react';
import api from '../services/api';
import AppointmentCard from './AppointmentCard';

// Doctor-only screen: shows appointments assigned to the logged-in doctor
function DoctorPanel() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/appointments/doctor')
      .then((res) => setAppointments(res.data))
      .catch(() => setError('Could not load doctor appointments.'))
      .finally(() => setLoading(false));
  }, []);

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
            key={a.appointmentNo}
            appointmentNo={a.appointmentNo}
            doctorName={a.patientName || a.doctorName}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={() => {}}
          />
        ))}
      </div>
    </div>
  );
}

export default DoctorPanel;
