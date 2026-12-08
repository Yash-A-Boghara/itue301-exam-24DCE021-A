import { formatDate } from '../utils';

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <div className="card appointment-card">
      <div className="card-header">
        <h3>{doctorName}</h3>
        <div>
          {visitType === 'video' && <span className="tag-video">VIDEO</span>}
          <span className={`badge badge-${status}`}>{status}</span>
        </div>
      </div>

      <p className="muted">Appointment No: {appointmentNo}</p>
      <p>Date: {formatDate(date)}</p>
      <p>Time: {timeSlot}</p>
      <p>Fee: ₹{fee}</p>

      {status === 'booked' && (
        <button className="btn btn-danger" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </div>
  );
}

export default AppointmentCard;
