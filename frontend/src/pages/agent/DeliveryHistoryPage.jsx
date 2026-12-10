import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function DeliveryHistoryPage() {
  const toast = useToast();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/agent/history')
      .then((res) => setHistory(res.data.history || []))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load history.'))
      .finally(() => setLoading(false));
  }, [toast]);

  return (
    <DashboardLayout title="Delivery History">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading delivery history..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Tracking #</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Shipment Status</th>
                  <th className="px-4 py-3">Assignment</th>
                  <th className="px-4 py-3">Completed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No completed or past delivery assignments yet.
                    </td>
                  </tr>
                ) : (
                  history.map((h) => (
                    <tr key={h.assignment_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-semibold text-navy-900">
                        {h.tracking_number}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{h.receiver_name}</div>
                        <div className="text-xs text-slate-500">{h.receiver_phone}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {h.receiver_city} - {h.receiver_pincode}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {formatINR(h.shipping_charge)} ({h.payment_method})
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={h.current_status} />
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {h.assignment_status}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(h.completed_at || h.assigned_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
