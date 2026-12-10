export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const STATUS_COLORS = {
  Booked: 'bg-slate-100 text-slate-800 border-slate-300',
  'Picked Up': 'bg-sky-50 text-sky-800 border-sky-200',
  'In Transit': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Arrived at Destination': 'bg-amber-50 text-amber-800 border-amber-200',
  'Out for Delivery': 'bg-orange-50 text-orange-800 border-orange-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
  'Delivery Failed': 'bg-red-50 text-red-800 border-red-200',
};

export const PAYMENT_STATUS_COLORS = {
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Refunded: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const VALID_TRANSITIONS = {
  Booked: ['Picked Up', 'Cancelled'],
  'Picked Up': ['In Transit', 'Cancelled'],
  'In Transit': ['Arrived at Destination', 'Cancelled'],
  'Arrived at Destination': ['Out for Delivery', 'Delivery Failed'],
  'Out for Delivery': ['Delivered', 'Delivery Failed'],
  'Delivery Failed': ['Out for Delivery', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

export const ALL_SHIPMENT_STATUSES = [
  'Booked',
  'Picked Up',
  'In Transit',
  'Arrived at Destination',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Delivery Failed',
];

export function downloadReceipt(shipment) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CourierFlow Receipt - ${shipment.tracking_number}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #102a43; margin: 32px; background: #fff; }
    .box { max-width: 760px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 8px; padding: 28px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #102a43; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 22px; font-weight: bold; color: #102a43; }
    .sub { font-size: 12px; color: #475569; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .card { border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; background: #f8fafc; }
    .card h4 { margin: 0 0 8px 0; font-size: 13px; text-transform: uppercase; color: #334e68; }
    .card p { margin: 3px 0; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 13px; }
    th { background: #102a43; color: #fff; }
    .total { text-align: right; font-size: 16px; font-weight: bold; margin-top: 16px; color: #102a43; }
    .footer { margin-top: 24px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="header">
      <div>
        <div class="brand">CourierFlow Express Pvt. Ltd.</div>
        <div class="sub">Courier Booking & Payment Receipt</div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:bold;font-size:15px;">Tracking #: ${shipment.tracking_number}</div>
        <div class="sub">Booked: ${formatDateTime(shipment.booking_date)}</div>
        <div class="sub">Status: ${shipment.current_status}</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h4>Sender Details</h4>
        <p><strong>${shipment.sender_name}</strong></p>
        <p>${shipment.sender_address}</p>
        <p>${shipment.sender_city}, ${shipment.sender_state} - ${shipment.sender_pincode}</p>
        <p>Phone: ${shipment.sender_phone}</p>
        <p>Origin Hub: ${shipment.origin_branch_name} (${shipment.origin_branch_code})</p>
      </div>
      <div class="card">
        <h4>Receiver Details</h4>
        <p><strong>${shipment.receiver_name}</strong></p>
        <p>${shipment.receiver_address}</p>
        <p>${shipment.receiver_city}, ${shipment.receiver_state} - ${shipment.receiver_pincode}</p>
        <p>Phone: ${shipment.receiver_phone}</p>
        <p>Dest. Hub: ${shipment.destination_branch_name} (${shipment.destination_branch_code})</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Parcel Type</th>
          <th>Description</th>
          <th>Weight</th>
          <th>Service</th>
          <th>Zone</th>
          <th>Est. Delivery</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${shipment.parcel_type}</td>
          <td>${shipment.parcel_description}</td>
          <td>${shipment.weight_kg} kg</td>
          <td>${shipment.delivery_type}</td>
          <td>${shipment.zone_type}</td>
          <td>${formatDate(shipment.estimated_delivery_date)}</td>
        </tr>
      </tbody>
    </table>

    <table>
      <thead>
        <tr>
          <th>Transaction Ref</th>
          <th>Payment Method</th>
          <th>Payment Status</th>
          <th>Paid Date</th>
          <th>Amount (INR)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${shipment.transaction_ref}</td>
          <td>${shipment.payment_method}</td>
          <td>${shipment.payment_status}</td>
          <td>${shipment.paid_at ? formatDateTime(shipment.paid_at) : 'Pending (COD)'}</td>
          <td><strong>${formatINR(shipment.shipping_charge)}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="total">Total Shipping Charge: ${formatINR(shipment.shipping_charge)}</div>

    <div class="footer">
      This is a computer-generated receipt from CourierFlow Courier Management System. Track your shipment anytime at /track/${shipment.tracking_number}.
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CourierFlow_Receipt_${shipment.tracking_number}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
