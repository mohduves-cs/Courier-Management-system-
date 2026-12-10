import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PackagePlus, Calculator, CheckCircle2, Download } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { formatINR, formatDate, downloadReceipt } from '../../utils/formatters';

const PARCEL_TYPES = [
  'Document',
  'Electronics',
  'Fragile',
  'Clothing',
  'Food/Perishable',
  'General Merchandise',
];

export function BookCourierPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [branches, setBranches] = useState([]);
  const [quote, setQuote] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdShipment, setCreatedShipment] = useState(null);

  const [form, setForm] = useState({
    origin_branch_id: '',
    destination_branch_id: '',
    delivery_type: 'Standard',
    parcel_type: 'General Merchandise',
    description: '',
    weight_kg: '1.5',
    declared_value: '1000',
    payment_method: 'UPI',
    estimated_delivery_date: '',
    sender_name: user?.full_name || '',
    sender_phone: user?.phone || '',
    sender_address: user?.customer?.address || '',
    sender_city: user?.customer?.city || '',
    sender_state: user?.customer?.state || '',
    sender_pincode: user?.customer?.pincode || '',
    receiver_name: '',
    receiver_phone: '',
    receiver_address: '',
    receiver_city: '',
    receiver_state: '',
    receiver_pincode: '',
  });

  useEffect(() => {
    api.get('/public/branches').then((res) => {
      const list = res.data.branches || [];
      setBranches(list);
      if (list.length >= 2) {
        setForm((prev) => ({
          ...prev,
          origin_branch_id: String(list[0].branch_id),
          destination_branch_id: String(list[1].branch_id),
          sender_city: prev.sender_city || list[0].city,
          sender_state: prev.sender_state || list[0].state,
          sender_pincode: prev.sender_pincode || list[0].pincode,
          receiver_city: list[1].city,
          receiver_state: list[1].state,
          receiver_pincode: list[1].pincode,
        }));
      }
    });
  }, []);

  const fetchQuote = useCallback(async (originId, destId, dType, weight) => {
    if (!originId || !destId || !weight || Number(weight) <= 0) return;
    try {
      const { data } = await api.post('/public/calculate-rate', {
        origin_branch_id: Number(originId),
        destination_branch_id: Number(destId),
        delivery_type: dType,
        weight_kg: Number(weight),
      });
      setQuote(data);
      setForm((prev) => ({
        ...prev,
        estimated_delivery_date: data.estimated_delivery_date,
      }));
    } catch {
      setQuote(null);
    }
  }, []);

  useEffect(() => {
    fetchQuote(form.origin_branch_id, form.destination_branch_id, form.delivery_type, form.weight_kg);
  }, [form.origin_branch_id, form.destination_branch_id, form.delivery_type, form.weight_kg, fetchQuote]);

  const handleBranchSelect = (side, branchId) => {
    const branch = branches.find((b) => String(b.branch_id) === String(branchId));
    if (side === 'origin') {
      setForm((prev) => ({
        ...prev,
        origin_branch_id: branchId,
        sender_city: branch?.city || prev.sender_city,
        sender_state: branch?.state || prev.sender_state,
        sender_pincode: branch?.pincode || prev.sender_pincode,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        destination_branch_id: branchId,
        receiver_city: branch?.city || prev.receiver_city,
        receiver_state: branch?.state || prev.receiver_state,
        receiver_pincode: branch?.pincode || prev.receiver_pincode,
      }));
    }
  };

  const fillSenderFromProfile = () => {
    setForm((prev) => ({
      ...prev,
      sender_name: user?.full_name || '',
      sender_phone: user?.phone || '',
      sender_address: user?.customer?.address || '',
      sender_city: user?.customer?.city || '',
      sender_state: user?.customer?.state || '',
      sender_pincode: user?.customer?.pincode || '',
    }));
    toast.info('Sender details filled from your profile.');
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/shipments', {
        ...form,
        origin_branch_id: Number(form.origin_branch_id),
        destination_branch_id: Number(form.destination_branch_id),
        weight_kg: Number(form.weight_kg),
        declared_value: Number(form.declared_value || 0),
      });
      setCreatedShipment(data.shipment);
      toast.success(`Courier booked! Tracking #: ${data.shipment.tracking_number}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to book courier.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdShipment) {
    return (
      <DashboardLayout title="Booking Confirmed">
        <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-navy-900">Courier Booked Successfully!</h2>
            <p className="text-sm text-slate-600 mt-1">
              Your shipment has been persisted in MySQL with initial tracking history recorded.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Tracking Number:</span>
              <span className="font-mono font-bold text-navy-900 text-base">
                {createdShipment.tracking_number}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Route:</span>
              <span className="font-medium">
                {createdShipment.sender_city} → {createdShipment.receiver_city}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Shipping Charge:</span>
              <span className="font-bold text-navy-900">{formatINR(createdShipment.shipping_charge)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Payment:</span>
              <span>
                {createdShipment.payment_method} ({createdShipment.payment_status})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Estimated Delivery:</span>
              <span>{formatDate(createdShipment.estimated_delivery_date)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={() => downloadReceipt(createdShipment)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
            >
              <Download className="h-4 w-4" />
              Download Receipt
            </button>
            <button
              onClick={() => navigate('/customer/bookings')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              View My Bookings
            </button>
            <button
              onClick={() => setCreatedShipment(null)}
              className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              Book Another
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Book a New Courier">
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Branches & Service */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <PackagePlus className="h-5 w-5 text-navy-800" />
              <h2 className="text-base font-bold text-navy-900">1. Route & Service Selection</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Origin Branch (Source Hub)</label>
                <select
                  value={form.origin_branch_id}
                  onChange={(e) => handleBranchSelect('origin', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  required
                >
                  {branches.map((b) => (
                    <option key={b.branch_id} value={b.branch_id}>
                      {b.city} — {b.branch_name} ({b.pincode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Branch (Target Hub)</label>
                <select
                  value={form.destination_branch_id}
                  onChange={(e) => handleBranchSelect('dest', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  required
                >
                  {branches.map((b) => (
                    <option key={b.branch_id} value={b.branch_id}>
                      {b.city} — {b.branch_name} ({b.pincode})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Speed</label>
                <select
                  name="delivery_type"
                  value={form.delivery_type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="Standard">Standard</option>
                  <option value="Express">Express</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  name="payment_method"
                  value={form.payment_method}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="UPI">UPI (Instant Demo Paid)</option>
                  <option value="Cash">Cash at Hub (Paid)</option>
                  <option value="COD">Cash on Delivery (Pending)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Delivery Date</label>
                <input
                  type="date"
                  name="estimated_delivery_date"
                  value={form.estimated_delivery_date}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
            </div>
          </div>

          {/* Sender Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-navy-900">2. Sender Details</h2>
              <button
                type="button"
                onClick={fillSenderFromProfile}
                className="text-xs font-semibold text-navy-800 hover:underline"
              >
                Fill from My Profile
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Name</label>
                <input
                  name="sender_name"
                  value={form.sender_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Phone (10 digits)</label>
                <input
                  name="sender_phone"
                  value={form.sender_phone}
                  onChange={handleChange}
                  maxLength={10}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Street Address</label>
              <input
                name="sender_address"
                value={form.sender_address}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                required
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  name="sender_city"
                  value={form.sender_city}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <input
                  name="sender_state"
                  value={form.sender_state}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                <input
                  name="sender_pincode"
                  value={form.sender_pincode}
                  onChange={handleChange}
                  maxLength={6}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
            </div>
          </div>

          {/* Receiver Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-navy-900">3. Receiver Details</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Receiver Name</label>
                <input
                  name="receiver_name"
                  value={form.receiver_name}
                  onChange={handleChange}
                  placeholder="Siddharth Rao"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Receiver Phone (10 digits)</label>
                <input
                  name="receiver_phone"
                  value={form.receiver_phone}
                  onChange={handleChange}
                  placeholder="9820112233"
                  maxLength={10}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Receiver Street Address</label>
              <input
                name="receiver_address"
                value={form.receiver_address}
                onChange={handleChange}
                placeholder="45 Nariman Point, Marine Drive"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                required
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  name="receiver_city"
                  value={form.receiver_city}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <input
                  name="receiver_state"
                  value={form.receiver_state}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                <input
                  name="receiver_pincode"
                  value={form.receiver_pincode}
                  onChange={handleChange}
                  maxLength={6}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
            </div>
          </div>

          {/* Parcel Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-navy-900">4. Parcel Information</h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Parcel Type</label>
                <select
                  name="parcel_type"
                  value={form.parcel_type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {PARCEL_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="500"
                  name="weight_kg"
                  value={form.weight_kg}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Declared Value (INR)</label>
                <input
                  type="number"
                  min="0"
                  name="declared_value"
                  value={form.declared_value}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Parcel Description</label>
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Laptop accessories and documents"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                required
              />
            </div>
          </div>
        </div>

        {/* Sticky Charge Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 sticky top-24 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Calculator className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Fare & Booking Summary</h2>
          </div>

          {quote ? (
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Zone Detected</span>
                <span className="font-semibold text-navy-900">{quote.zone_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Delivery Type</span>
                <span className="font-semibold">{quote.delivery_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Base Charge</span>
                <span>{formatINR(quote.base_charge)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  Weight ({quote.weight_kg} kg × {formatINR(quote.per_kg_rate)})
                </span>
                <span>{formatINR(quote.weight_kg * quote.per_kg_rate)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-navy-900">
                <span>Total Charge</span>
                <span>{formatINR(quote.total_charge)}</span>
              </div>
              <p className="text-xs text-slate-500 pt-1">
                Payment Mode: <strong>{form.payment_method}</strong> (
                {form.payment_method === 'COD' ? 'Pay at delivery' : 'Marked Paid on booking'})
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Select branches and valid weight to calculate charges.</p>
          )}

          <button
            type="submit"
            disabled={submitting || !quote}
            className="w-full py-3 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {submitting ? 'Confirming Booking...' : 'Confirm & Book Courier'}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
