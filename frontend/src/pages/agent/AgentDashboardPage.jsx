import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Truck, CheckCircle2, AlertOctagon, Package, ArrowRight } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR } from '../../utils/formatters';

export function AgentDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/agent/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load agent dashboard.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAvailability = async (nextStatus) => {
    try {
      await api.patch('/agent/availability', { availability_status: nextStatus });
      toast.success(`Availability updated to ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  return (
    <DashboardLayout title="Delivery Agent Dashboard">
      {loading ? (
        <LoadingSpinner label="Loading assigned deliveries..." />
      ) : !data ? (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm">Unable to load dashboard.</div>
      ) : (
        <div className="space-y-6">
          {/* Agent Profile & Availability Strip */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                {data.agent.employee_code} • {data.agent.branch_name} ({data.agent.branch_city})
              </p>
              <h2 className="text-lg font-bold text-navy-900 mt-0.5">
                Vehicle: {data.agent.vehicle_type} ({data.agent.vehicle_number})
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Availability:</span>
              {['Available', 'On Delivery', 'Off Duty'].map((st) => (
                <button
                  key={st}
                  onClick={() => handleAvailability(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    data.agent.availability_status === st
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Total Assigned</span>
                <Package className="h-5 w-5 text-navy-700" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.total_assigned || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Active Queue</span>
                <Truck className="h-5 w-5 text-sky-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.active_deliveries || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Completed</span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.completed_deliveries || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Failed Attempts</span>
                <AlertOctagon className="h-5 w-5 text-red-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{data.stats.failed_deliveries || 0}</p>
            </div>
          </div>

          {/* Active Deliveries */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900">Active Assigned Deliveries</h3>
              <Link
                to="/agent/update-status"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:underline"
              >
                Update Delivery Status <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Tracking #</th>
                    <th className="px-5 py-3">Recipient & Address</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3">Current Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.active_deliveries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                        No active deliveries assigned to you right now.
                      </td>
                    </tr>
                  ) : (
                    data.active_deliveries.map((d) => (
                      <tr key={d.shipment_id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono font-semibold text-navy-900">
                          {d.tracking_number}
                        </td>
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{d.receiver_name} ({d.receiver_phone})</div>
                          <div className="text-xs text-slate-500">
                            {d.receiver_address}, {d.receiver_city} - {d.receiver_pincode}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <span className="font-semibold">{d.payment_method}</span> •{' '}
                          <StatusBadge status={d.payment_status} type="payment" />
                          {d.payment_method === 'COD' && d.payment_status === 'Pending' && (
                            <div className="text-amber-700 font-semibold mt-0.5">
                              Collect {formatINR(d.shipping_charge)}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={d.current_status} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            to={`/agent/update-status?shipmentId=${d.shipment_id}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
                          >
                            Update Status
                          </Link>
                        </td>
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
