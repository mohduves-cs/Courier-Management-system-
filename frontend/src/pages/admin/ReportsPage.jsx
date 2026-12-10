import { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { formatINR } from '../../utils/formatters';

export function ReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/reports')
      .then((res) => setReports(res.data))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to generate reports.'))
      .finally(() => setLoading(false));
  }, [toast]);

  const exportMonthlyCsv = () => {
    if (!reports?.monthly_revenue?.length) return;
    const headers = [
      'Month',
      'Total Shipments',
      'Delivered',
      'Cancelled',
      'Collected Revenue (INR)',
      'Pending Revenue (INR)',
      'Avg Charge (INR)',
    ];
    const rows = reports.monthly_revenue.map((r) => [
      r.month_label,
      r.total_shipments,
      r.delivered_count,
      r.cancelled_count,
      r.collected_revenue,
      r.pending_revenue,
      r.avg_shipping_charge,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CourierFlow_Monthly_Revenue_Report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout title="Shipment & Revenue Reports">
      {loading ? (
        <LoadingSpinner label="Generating SQL View reports..." />
      ) : !reports ? (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm">Failed to load reports.</div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              onClick={exportMonthlyCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
            >
              <Download className="h-4 w-4" />
              Export Monthly Revenue CSV
            </button>
          </div>

          {/* Monthly Revenue Report */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Monthly Revenue & Shipment Volume</h2>
              <p className="text-xs text-slate-500">Source: MySQL View vw_monthly_revenue_report</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reports.monthly_revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month_label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, name) => (name.includes('Revenue') ? formatINR(v) : v)} />
                  <Bar dataKey="collected_revenue" name="Collected Revenue" fill="#102a43" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending_revenue" name="Pending Revenue" fill="#9fb3c8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Month</th>
                    <th className="px-4 py-2.5">Shipments</th>
                    <th className="px-4 py-2.5">Delivered</th>
                    <th className="px-4 py-2.5">Cancelled</th>
                    <th className="px-4 py-2.5">Collected</th>
                    <th className="px-4 py-2.5">Pending COD</th>
                    <th className="px-4 py-2.5">Avg Charge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reports.monthly_revenue.map((m) => (
                    <tr key={m.billing_month}>
                      <td className="px-4 py-2.5 font-semibold text-navy-900">{m.month_label}</td>
                      <td className="px-4 py-2.5">{m.total_shipments}</td>
                      <td className="px-4 py-2.5 text-emerald-700 font-medium">{m.delivered_count}</td>
                      <td className="px-4 py-2.5 text-rose-700">{m.cancelled_count}</td>
                      <td className="px-4 py-2.5 font-semibold">{formatINR(m.collected_revenue)}</td>
                      <td className="px-4 py-2.5">{formatINR(m.pending_revenue)}</td>
                      <td className="px-4 py-2.5">{formatINR(m.avg_shipping_charge)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Branch Performance + Agent Workload */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-base font-bold text-navy-900">Branch Performance</h2>
                <p className="text-xs text-slate-500">Source: MySQL View vw_branch_performance</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Branch</th>
                      <th className="px-4 py-2.5">Outgoing</th>
                      <th className="px-4 py-2.5">Incoming</th>
                      <th className="px-4 py-2.5">Paid Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {reports.branch_performance.map((b) => (
                      <tr key={b.branch_id}>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-navy-900">{b.city}</div>
                          <div className="text-xs text-slate-500">{b.branch_code}</div>
                        </td>
                        <td className="px-4 py-2.5">{b.outgoing_shipments}</td>
                        <td className="px-4 py-2.5">{b.incoming_shipments}</td>
                        <td className="px-4 py-2.5 font-semibold">{formatINR(b.outgoing_paid_revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-base font-bold text-navy-900">Delivery Agent Workload</h2>
                <p className="text-xs text-slate-500">Source: MySQL View vw_agent_workload</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Agent</th>
                      <th className="px-4 py-2.5">Active</th>
                      <th className="px-4 py-2.5">Completed</th>
                      <th className="px-4 py-2.5">Failed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {reports.agent_workload.map((a) => (
                      <tr key={a.agent_id}>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-navy-900">{a.agent_name}</div>
                          <div className="text-xs text-slate-500">{a.branch_city}</div>
                        </td>
                        <td className="px-4 py-2.5">{a.active_assignments}</td>
                        <td className="px-4 py-2.5 text-emerald-700 font-semibold">{a.completed_assignments}</td>
                        <td className="px-4 py-2.5 text-rose-700">{a.failed_assignments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Service & Payment Breakdown */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-navy-900">Service Type & Zone Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Delivery Type</th>
                    <th className="px-4 py-2.5">Zone</th>
                    <th className="px-4 py-2.5">Shipments</th>
                    <th className="px-4 py-2.5">Avg Weight (kg)</th>
                    <th className="px-4 py-2.5">Total Charge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reports.service_breakdown.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 font-semibold text-navy-900">{row.delivery_type}</td>
                      <td className="px-4 py-2.5">{row.zone_type}</td>
                      <td className="px-4 py-2.5">{row.shipment_count}</td>
                      <td className="px-4 py-2.5">{row.avg_weight_kg} kg</td>
                      <td className="px-4 py-2.5 font-semibold">{formatINR(row.total_charge)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
