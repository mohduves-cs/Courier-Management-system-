import { useState, useEffect, useCallback } from 'react';
import { Search, CheckCircle2, Save } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR, formatDateTime } from '../../utils/formatters';

export function ManagePaymentsPage() {
  const toast = useToast();
  const [data, setData] = useState({ payments: [], rates: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');

  const [editingRates, setEditingRates] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/payments', {
        params: { q, status: statusFilter, method: methodFilter },
      });
      setData(res.data);
      const map = {};
      (res.data.rates || []).forEach((r) => {
        map[r.rate_id] = {
          base_charge: r.base_charge,
          per_kg_rate: r.per_kg_rate,
          estimated_days: r.estimated_days,
        };
      });
      setEditingRates(map);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, methodFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkPaid = async (paymentId) => {
    try {
      await api.patch(`/admin/payments/${paymentId}/status`, { payment_status: 'Paid' });
      toast.success('Payment marked as Paid.');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update payment.');
    }
  };

  const handleSaveRate = async (rateId) => {
    const r = editingRates[rateId];
    if (!r) return;
    try {
      await api.put(`/admin/rates/${rateId}`, r);
      toast.success('Shipping rate updated.');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update rate.');
    }
  };

  return (
    <DashboardLayout title="Payments & Shipping Charges">
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs font-semibold uppercase text-slate-500">Collected (Paid)</span>
            <p className="mt-2 text-2xl font-bold text-emerald-700">{formatINR(data.summary.total_paid)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs font-semibold uppercase text-slate-500">Pending (COD)</span>
            <p className="mt-2 text-2xl font-bold text-amber-700">{formatINR(data.summary.total_pending)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs font-semibold uppercase text-slate-500">Refunded</span>
            <p className="mt-2 text-2xl font-bold text-slate-700">{formatINR(data.summary.total_refunded)}</p>
          </div>
        </div>

        {/* Shipping Rates Manager */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-navy-900">Manage Shipping Rates Matrix</h2>
            <p className="text-xs text-slate-500">
              Used dynamically by MySQL function fn_calculate_shipping_charge
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Delivery Type</th>
                  <th className="px-4 py-3">Zone</th>
                  <th className="px-4 py-3">Base Charge (INR)</th>
                  <th className="px-4 py-3">Per Kg Rate (INR)</th>
                  <th className="px-4 py-3">Est. Days</th>
                  <th className="px-4 py-3 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.rates.map((r) => {
                  const draft = editingRates[r.rate_id] || r;
                  return (
                    <tr key={r.rate_id}>
                      <td className="px-4 py-2.5 font-semibold text-navy-900">{r.delivery_type}</td>
                      <td className="px-4 py-2.5">{r.zone_type}</td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          step="1"
                          value={draft.base_charge}
                          onChange={(e) =>
                            setEditingRates((prev) => ({
                              ...prev,
                              [r.rate_id]: { ...draft, base_charge: e.target.value },
                            }))
                          }
                          className="w-28 px-2.5 py-1 border border-slate-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          step="1"
                          value={draft.per_kg_rate}
                          onChange={(e) =>
                            setEditingRates((prev) => ({
                              ...prev,
                              [r.rate_id]: { ...draft, per_kg_rate: e.target.value },
                            }))
                          }
                          className="w-28 px-2.5 py-1 border border-slate-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min="1"
                          value={draft.estimated_days}
                          onChange={(e) =>
                            setEditingRates((prev) => ({
                              ...prev,
                              [r.rate_id]: { ...draft, estimated_days: e.target.value },
                            }))
                          }
                          className="w-20 px-2.5 py-1 border border-slate-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => handleSaveRate(r.rate_id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Update
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payments Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap gap-3 items-center justify-between">
            <h2 className="text-base font-bold text-navy-900">Payment Transactions</h2>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search tracking #, TXN, customer..."
                  className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">All Methods</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="COD">COD</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Refunded">Refunded</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading payment transactions..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">TXN Ref</th>
                    <th className="px-4 py-3">Tracking #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Paid At</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.payments.map((p) => (
                    <tr key={p.payment_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">{p.transaction_ref}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-navy-900">{p.tracking_number}</td>
                      <td className="px-4 py-3">{p.customer_name}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{p.payment_method}</td>
                      <td className="px-4 py-3 font-bold text-navy-900">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.payment_status} type="payment" />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {p.paid_at ? formatDateTime(p.paid_at) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.payment_status === 'Pending' && p.current_status !== 'Cancelled' && (
                          <button
                            onClick={() => handleMarkPaid(p.payment_id)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
