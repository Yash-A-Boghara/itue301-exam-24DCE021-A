export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

export const VISIT_TYPES = [
  { value: 'in-person', label: 'In-person' },
  { value: 'video', label: 'Video' },
];

export const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

// Doctors move an appointment one step forward
export const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

// Backend errors look like { error: { message } }
export function getErrorMessage(err, fallback) {
  if (!err.response) return 'Cannot reach the server. Is the backend running?';
  return err.response.data?.error?.message || fallback;
}

// "2026-12-08" or "2026-12-08T00:00:00.000Z" -> "08/12/2026"
export function formatDate(date) {
  if (!date) return '';
  const [year, month, day] = String(date).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

// In-person pays full fee, video pays 80% rounded to nearest rupee
export function calculateFee(consultationFee, visitType) {
  if (visitType === 'video') return Math.round(consultationFee * 0.8);
  return consultationFee;
}
