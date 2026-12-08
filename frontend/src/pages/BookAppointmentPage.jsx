import { useEffect, useState } from 'react';
import api from '../services/api';
import DoctorInfoCard from '../components/DoctorInfoCard';
import { TIME_SLOTS, VISIT_TYPES, calculateFee, getErrorMessage } from '../utils';

// Earliest date that can be picked (YYYY-MM-DD)
const TODAY = new Date().toLocaleDateString('en-CA');

function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/doctors')
      .then((res) => setDoctors(res.data.filter((d) => d.isAvailable)))
      .catch((err) =>
        setMessage({ type: 'error', text: getErrorMessage(err, 'Could not load doctors.') })
      );
  }, []);

  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  // Derived value: calculated while rendering, not stored in state
  const fee = selectedDoctor
    ? calculateFee(selectedDoctor.consultationFee, visitType)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    setLoading(true);
    try {
      await api.post('/appointments', { doctorId, date, timeSlot, visitType });
      setMessage({ type: 'success', text: 'Appointment booked successfully.' });
      setTimeSlot('');
    } catch (err) {
      setMessage({
        type: 'error',
        text: getErrorMessage(err, 'Booking failed. Please try again.'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page two-col">
      <form className="card form" onSubmit={handleSubmit}>
        <h2>Book Appointment</h2>
        {message.text && <p className={message.type}>{message.text}</p>}

        <label htmlFor="doctor">Doctor</label>
        <select
          id="doctor"
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          required
        >
          <option value="">Select doctor</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name} - {d.specialization}
            </option>
          ))}
        </select>

        <label htmlFor="date">Date</label>
        <input
          id="date"
          type="date"
          min={TODAY}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <label htmlFor="timeSlot">Time slot</label>
        <select
          id="timeSlot"
          value={timeSlot}
          onChange={(e) => setTimeSlot(e.target.value)}
          required
        >
          <option value="">Select time slot</option>
          {TIME_SLOTS.map((slot) => (
            <option key={slot} value={slot}>
              {slot}
            </option>
          ))}
        </select>

        <label htmlFor="visitType">Visit type</label>
        <select
          id="visitType"
          value={visitType}
          onChange={(e) => setVisitType(e.target.value)}
        >
          {VISIT_TYPES.map((v) => (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          ))}
        </select>

        <p className="fee">Payable fee: ₹{fee}</p>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Booking...' : 'Book Appointment'}
        </button>
      </form>

      <DoctorInfoCard doctor={selectedDoctor} />
    </div>
  );
}

export default BookAppointmentPage;
