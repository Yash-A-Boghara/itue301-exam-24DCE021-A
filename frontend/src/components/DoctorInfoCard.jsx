import { calculateFee } from '../utils';

// Shows details of the doctor selected on the booking page
function DoctorInfoCard({ doctor }) {
  if (!doctor) {
    return (
      <aside className="card doctor-panel">
        <p className="muted">Select a doctor to see details.</p>
      </aside>
    );
  }

  return (
    <aside className="card doctor-panel">
      <h3>{doctor.name}</h3>
      <p className="muted">{doctor.specialization}</p>
      <p>In-person fee: ₹{calculateFee(doctor.consultationFee, 'in-person')}</p>
      <p>Video fee: ₹{calculateFee(doctor.consultationFee, 'video')}</p>
    </aside>
  );
}

export default DoctorInfoCard;
