import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR } from '../../utils/formatters';

export function UpdateDeliveryStatusPage() {
  const [searchParams] = useSearchParams();
  const initialShipmentId = searchParams.get('shipmentId') || '';
  const toast = useToast();

  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(initialShipmentId);
  const [nextStatus, setNextStatus] = useState('');
  const [location, setLocation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/agent/deliveries');
      const list = data.deliveries || [];
      setDeliveries(list);
      if (list.length > 0) {
        const chosen = list.find((d) => String(d.shipment_id) === String(initialShipmentId)) || list[0];
        setSelectedId(String(chosen.shipment_id));
        const allowed = chosen.allowed_next_statuses || [];
        setNextStatus(allowed[0] || '');
        setLocation(`${chosen.receiver_city} - ${chosen.receiver_pincode}`);
      } else {
        setSelectedId('');
        setNextStatus('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load deliveries.');
    } finally {
      setLoading(false);
    }
  }, [initialShipmentId, toast]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const selectedShipment = deliveries.find((d) => String(d.shipment_id) === String(selectedId));
  const allowedNext = selectedShipment?.allowed_next_statuses || [];

  const handleSelectShipment = (id) => {
    setSelectedId(id);
    const found = deliveries.find((d) => String(d.shipment_id) === String(id));
    const opts = found?.allowed_next_statuses || [];
    setNextStatus(opts[0] || '');
    if (found) {
      setLocation(`${found.receiver_city} - ${found.receiver_pincode}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedId || !nextStatus) return;
    setSubmitting(true);
    try {
      await api.patch(`/shipments/${selectedId}/status`, {
        status: nextStatus,
        location,
        remarks,
      });
      toast.success(`Shipment updated to '${nextStatus}'.`);
      setRemarks('');
      await loadDeliveries();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Update Delivery Status">
      {loading ? (
        <LoadingSpinner label="Loading active shipments..." />
      ) : deliveries.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          You have no active deliveries awaiting status updates.
        </div>
      ) : (
        <div className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <ClipboardCheck className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Record Delivery Progress</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Assigned Shipment
              </label>
              <select
                value={selectedId}
                onChange={(e) => handleSelectShipment(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {deliveries.map((d) => (
                  <option key={d.shipment_id} value={d.shipment_id}>
                    {d.tracking_number} — {d.receiver_name} ({d.receiver_city}) [{d.current_status}]
                  </option>
                ))}
              </select>
            </div>

            {selectedShipment && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-navy-900">Current Status:</span>
                  <StatusBadge status={selectedShipment.current_status} />
                </div>
                <p>
                  <strong>Recipient:</strong> {selectedShipment.receiver_name} ({selectedShipment.receiver_phone})
                </p>
                <p>
                  <strong>Address:</strong> {selectedShipment.receiver_address}, {selectedShipment.receiver_city} -{' '}
                  {selectedShipment.receiver_pincode}
                </p>
                {selectedShipment.payment_method === 'COD' && selectedShipment.payment_status === 'Pending' && (
                  <p className="text-amber-800 font-semibold">
                    COD Collection Due: {formatINR(selectedShipment.shipping_charge)} (automatically marked Paid on Delivered)
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Next Valid Status</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
                required
              >
                {allowedNext.length === 0 ? (
                  <option value="">No transitions available</option>
                ) : (
                  allowedNext.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Indore - Vijay Nagar Sector 54"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Remarks</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Handed over to recipient / Door locked, will re-attempt tomorrow"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting || allowedNext.length === 0}
              className="w-full py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold disabled:opacity-50"
            >
              {submitting ? 'Updating Status...' : `Mark as ${nextStatus || 'Updated'}`}
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
