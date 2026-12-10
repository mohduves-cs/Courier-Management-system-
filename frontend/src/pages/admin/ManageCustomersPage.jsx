import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatINR, formatDate } from '../../utils/formatters';

export function ManageCustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/customers', { params: { q } });
      setCustomers(data.customers || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [q, toast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const { data } = await api.patch(`/admin/users/${toggleTarget.user_id}/toggle-active`);
      toast.success(data.message);
      setToggleTarget(null);
      loadCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update customer status.');
    } finally {
      setToggling(false);
    }
  };

  return (
    <DashboardLayout title="Manage Customers">
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customers by name, email, phone, or city..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading customers..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Address</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Total Spend</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {customers.map((c) => (
                    <tr key={c.customer_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-navy-900">{c.full_name}</div>
                        <div className="text-xs text-slate-500">Joined {formatDate(c.created_at)}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{c.email}</div>
                        <div className="text-slate-500">{c.phone}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{c.address}</div>
                        <div>{c.city}, {c.state} - {c.pincode}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-navy-900">{c.total_shipments}</td>
                      <td className="px-4 py-3 font-medium">{formatINR(c.total_spent)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            c.is_active
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {c.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setToggleTarget(c)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                        >
                          {c.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? 'Deactivate Customer' : 'Activate Customer'}
        message={`Are you sure you want to ${toggleTarget?.is_active ? 'deactivate' : 'activate'} ${toggleTarget?.full_name}'s account?`}
        confirmLabel={toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
        danger={Boolean(toggleTarget?.is_active)}
        loading={toggling}
        onConfirm={handleToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </DashboardLayout>
  );
}
