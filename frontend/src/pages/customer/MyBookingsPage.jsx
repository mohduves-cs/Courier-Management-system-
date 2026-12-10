import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, XCircle, Eye, X } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TrackingTimeline } from '../../components/TrackingTimeline';
import {
  formatINR,
  formatDate,
  formatDateTime,
  ALL_SHIPMENT_STATUSES,
  downloadReceipt,
} from '../../utils/formatters';

export function MyBookingsPage() {
  const toast = useToast();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [deliveryType, setDeliveryType] = useState('');

  const [detailModal, setDetailModal] = useState(null);
  const [detailHistory, setDetailHistory] = useState([]);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/shipments/my', {
        params: { q, status, delivery_type: deliveryType },
      });
      setShipments(data.shipments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [q, status, deliveryType, toast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const openDetails = async (shipmentId) => {
    try {
      const { data } = await api.get(`/shipments/${shipmentId}`);
      setDetailModal(data.shipment);
      setDetailHistory(data.tracking_history || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load details.');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/shipments/${cancelTarget.shipment_id}/cancel`, {
        remarks: 'Cancelled by customer from My Bookings',
      });
      toast.success(`Booking ${cancelTarget.tracking_number} cancelled.`);
      setCancelTarget(null);
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardLayout title="My Bookings">
      <div className="space-y-5">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tracking #, receiver, city..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">All Statuses</option>
              {ALL_SHIPMENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={deliveryType}
              onChange={(e) => setDeliveryType(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">All Types</option>
              <option value="Standard">Standard</option>
              <option value="Express">Express</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading your bookings..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Tracking #</th>
                    <th className="px-4 py-3">Receiver</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Parcel</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Est. Delivery</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {shipments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                        No bookings match your filters.
                      </td>
                    </tr>
                  ) : (
                    shipments.map((s) => {
                      const canCancel = ['Booked', 'Picked Up'].includes(s.current_status);
                      return (
                        <tr key={s.shipment_id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono font-semibold text-navy-900">
                            {s.tracking_number}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">{s.receiver_name}</div>
                            <div className="text-xs text-slate-500">{s.receiver_city}</div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {s.sender_city} → {s.receiver_city}
                            <div className="text-slate-500">{s.delivery_type}</div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {s.parcel_type} ({s.weight_kg} kg)
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-navy-900">{formatINR(s.shipping_charge)}</div>
                            <div className="mt-0.5 flex items-center gap-1">
                              <span className="text-xs text-slate-500">{s.payment_method}</span>
                              <StatusBadge status={s.payment_status} type="payment" />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={s.current_status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {formatDate(s.estimated_delivery_date)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => openDetails(s.shipment_id)}
                                title="View Details & Timeline"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => downloadReceipt(s)}
                                title="Download Receipt"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-navy-800"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                              {canCancel && (
                                <button
                                  onClick={() => setCancelTarget(s)}
                                  title="Cancel Booking"
                                  className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600"
                                >
                                  <XCircle className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Details Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Shipment Details</p>
                <h3 className="text-xl font-bold font-mono text-navy-900">
                  {detailModal.tracking_number}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Booked on {formatDateTime(detailModal.booking_date)}
                </p>
              </div>
              <button onClick={() => setDetailModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold uppercase text-slate-500 mb-1">Sender</p>
                <p className="font-semibold text-navy-900">{detailModal.sender_name}</p>
                <p className="text-slate-600">{detailModal.sender_address}</p>
                <p className="text-slate-600">
                  {detailModal.sender_city}, {detailModal.sender_state} - {detailModal.sender_pincode}
                </p>
                <p className="text-slate-500 text-xs mt-1">Phone: {detailModal.sender_phone}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold uppercase text-slate-500 mb-1">Receiver</p>
                <p className="font-semibold text-navy-900">{detailModal.receiver_name}</p>
                <p className="text-slate-600">{detailModal.receiver_address}</p>
                <p className="text-slate-600">
                  {detailModal.receiver_city}, {detailModal.receiver_state} - {detailModal.receiver_pincode}
                </p>
                <p className="text-slate-500 text-xs mt-1">Phone: {detailModal.receiver_phone}</p>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-navy-900 mb-3">Tracking Timeline</h4>
              <TrackingTimeline history={detailHistory} />
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-200">
              <Link
                to={`/track/${detailModal.tracking_number}`}
                className="text-xs font-semibold text-navy-800 hover:underline"
              >
                Open Public Tracking Link →
              </Link>
              <button
                onClick={() => downloadReceipt(detailModal)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
              >
                <Download className="h-4 w-4" />
                Download Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Courier Booking"
        message={`Are you sure you want to cancel tracking #${cancelTarget?.tracking_number}? Paid amounts will be marked as Refunded.`}
        confirmLabel="Yes, Cancel Booking"
        danger
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
}
