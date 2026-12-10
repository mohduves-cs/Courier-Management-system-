const VALID_TRANSITIONS = {
  Booked: ['Picked Up', 'Cancelled'],
  'Picked Up': ['In Transit', 'Cancelled'],
  'In Transit': ['Arrived at Destination', 'Cancelled'],
  'Arrived at Destination': ['Out for Delivery', 'Delivery Failed'],
  'Out for Delivery': ['Delivered', 'Delivery Failed'],
  'Delivery Failed': ['Out for Delivery', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

const AGENT_ALLOWED_NEXT = {
  Booked: ['Picked Up'],
  'Picked Up': ['In Transit'],
  'In Transit': ['Arrived at Destination'],
  'Arrived at Destination': ['Out for Delivery', 'Delivery Failed'],
  'Out for Delivery': ['Delivered', 'Delivery Failed'],
  'Delivery Failed': ['Out for Delivery'],
  Delivered: [],
  Cancelled: [],
};

const ALL_STATUSES = [
  'Booked',
  'Picked Up',
  'In Transit',
  'Arrived at Destination',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Delivery Failed',
];

function isValidTransition(fromStatus, toStatus) {
  const allowed = VALID_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function generateTrackingNumber() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `CF${yy}${mm}${dd}${rand}`;
}

module.exports = {
  VALID_TRANSITIONS,
  AGENT_ALLOWED_NEXT,
  ALL_STATUSES,
  isValidTransition,
  generateTrackingNumber,
};
