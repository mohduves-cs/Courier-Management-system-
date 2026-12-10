import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, CheckCircle2, IndianRupee, PlusCircle, Search } from 'lucide-react';
import api from '../../api/client';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR, formatDate } from '../../utils/formatters';

export function CustomerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/shipments/customer-dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Customer Dashboard">
      {loading ? (
        <LoadingSpinner label="Loading your courier summary..." />
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">{error}</div>
      ) : (
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3">
            <Link
              to="/customer/book"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
            >
              <PlusCircle className="h-4 w-4" />
              Book New Courier
            </Link>
            <Link
              to="/customer/track"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              <Search className="h-4 w-4" />
              Track Shipment
            </Link>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Total Bookings</span>
                <Package className="h-5 w-5 text-navy-700" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.total_bookings || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Active Shipments</span>
                <Truck className="h-5 w-5 text-sky-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.active_shipments || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Delivered</span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.delivered_count || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Total Paid</span>
                <IndianRupee className="h-5 w-5 text-navy-700" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{formatINR(data.stats.total_paid)}</p>
              {Number(data.stats.pending_cod) > 0 && (
                <p className="text-xs text-amber-700 mt-1">
                  Pending COD: {formatINR(data.stats.pending_cod)}
                </p>
              )}
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">Recent Bookings</h2>
              <Link to="/customer/bookings" className="text-xs font-semibold text-navy-800 hover:underline">
                View All Bookings →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Tracking #</th>
                    <th className="px-5 py-3">Receiver</th>
                    <th className="px-5 py-3">Route</th>
                    <th className="px-5 py-3">Service</th>
                    <th className="px-5 py-3">Charge</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Booked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.recent_bookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                        No bookings yet. Click &quot;Book New Courier&quot; to get started.
                      </td>
                    </tr>
                  ) : (
                    data.recent_bookings.map((row) => (
                      <tr key={row.shipment_id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono font-semibold text-navy-900">
                          {row.tracking_number}
                        </td>
                        <td className="px-5 py-3">{row.receiver_name}</td>
                        <td className="px-5 py-3">
                          {row.sender_city} → {row.receiver_city}
                        </td>
                        <td className="px-5 py-3">{row.delivery_type}</td>
                        <td className="px-5 py-3 font-medium">{formatINR(row.shipping_charge)}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={row.current_status} />
                        </td>
                        <td className="px-5 py-3 text-slate-500">{formatDate(row.booking_date)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
