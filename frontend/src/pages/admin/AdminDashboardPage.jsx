import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  Users,
  IndianRupee,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import api from '../../api/client';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR, formatDate } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <LoadingSpinner label="Loading analytics from MySQL..." />
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          {error || 'Unable to load dashboard.'}
        </div>
      </DashboardLayout>
    );
  }

  const { kpis, status_chart, monthly_revenue, recent_shipments } = data;

  const cards = [
    { label: 'Total Couriers', value: kpis.total_couriers, icon: Package, color: 'text-navy-800' },
    { label: 'Pending Deliveries', value: kpis.pending_deliveries, icon: Clock, color: 'text-amber-600' },
    { label: 'In-Transit', value: kpis.in_transit_couriers, icon: Truck, color: 'text-indigo-600' },
    { label: 'Delivered', value: kpis.delivered_couriers, icon: CheckCircle2, color: 'text-emerald-600' },
    { label: 'Cancelled', value: kpis.cancelled_couriers, icon: XCircle, color: 'text-rose-600' },
    { label: 'Total Customers', value: kpis.total_customers, icon: Users, color: 'text-sky-700' },
    {
      label: 'Total Revenue',
      value: formatINR(kpis.total_revenue),
      sub: `Pending COD: ${formatINR(kpis.pending_revenue)}`,
      icon: IndianRupee,
      color: 'text-emerald-700',
    },
  ];

  return (
    <DashboardLayout title="Admin Dashboard">
      <div className="space-y-6">
        {/* 7 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-slate-500">{c.label}</span>
                  <Icon className={`h-5 w-5 ${c.color}`} />
                </div>
                <p className="mt-2 text-2xl font-bold text-navy-900">{c.value}</p>
                {c.sub && <p className="text-xs text-slate-500 mt-1">{c.sub}</p>}
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-base font-bold text-navy-900 mb-1">Shipments by Status</h2>
            <p className="text-xs text-slate-500 mb-4">Live count grouped by shipment lifecycle status</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={status_chart} margin={{ top: 10, right: 16, left: -10, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Shipments" fill="#102a43" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-base font-bold text-navy-900 mb-1">Monthly Collected Revenue (INR)</h2>
            <p className="text-xs text-slate-500 mb-4">Powered by MySQL view vw_monthly_revenue_report</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly_revenue} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month_label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Line
                    type="monotone"
                    dataKey="collected_revenue"
                    name="Collected Revenue"
                    stroke="#102a43"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Couriers */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900">Recent Courier Bookings</h2>
            <Link to="/admin/couriers" className="text-xs font-semibold text-navy-800 hover:underline">
              Manage All Couriers →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Tracking #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recent_shipments.map((s) => (
                  <tr key={s.shipment_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-navy-900">{s.tracking_number}</td>
                    <td className="px-4 py-3">{s.customer_name}</td>
                    <td className="px-4 py-3 text-xs">
                      {s.origin_city} → {s.destination_city}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {s.assigned_agent_name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 font-medium">{formatINR(s.shipping_charge)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.current_status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(s.booking_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
