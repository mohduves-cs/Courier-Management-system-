import { useState, useEffect, useCallback } from 'react';
import { UserPlus, Edit2, X } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const EMPTY_AGENT = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  branch_id: '',
  employee_code: '',
  vehicle_number: '',
  vehicle_type: 'Bike',
  availability_status: 'Available',
};

export function ManageAgentsPage() {
  const toast = useToast();
  const [agents, setAgents] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_AGENT);
  const [saving, setSaving] = useState(false);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/agents', {
        params: { branch_id: branchFilter, status: statusFilter },
      });
      setAgents(data.agents || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load delivery agents.');
    } finally {
      setLoading(false);
    }
  }, [branchFilter, statusFilter, toast]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    api.get('/public/branches').then((res) => setBranches(res.data.branches || []));
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_AGENT,
      branch_id: branches[0]?.branch_id ? String(branches[0].branch_id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      ...EMPTY_AGENT,
      full_name: a.full_name,
      branch_id: String(a.branch_id),
      vehicle_number: a.vehicle_number,
      vehicle_type: a.vehicle_type,
      availability_status: a.availability_status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/agents/${editing.agent_id}`, {
          branch_id: Number(form.branch_id),
          vehicle_number: form.vehicle_number,
          vehicle_type: form.vehicle_type,
          availability_status: form.availability_status,
        });
        toast.success('Delivery agent updated.');
      } else {
        await api.post('/admin/agents', {
          ...form,
          branch_id: Number(form.branch_id),
        });
        toast.success('Delivery agent created.');
      }
      setModalOpen(false);
      loadAgents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save delivery agent.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Manage Delivery Agents">
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.branch_id} value={b.branch_id}>
                  {b.city} ({b.branch_code})
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">All Availability</option>
              <option value="Available">Available</option>
              <option value="On Delivery">On Delivery</option>
              <option value="Off Duty">Off Duty</option>
            </select>
          </div>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
          >
            <UserPlus className="h-4 w-4" />
            Add Delivery Agent
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading delivery agents..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Agent</th>
                    <th className="px-4 py-3">Branch</th>
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Workload</th>
                    <th className="px-4 py-3">Availability</th>
                    <th className="px-4 py-3 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {agents.map((a) => (
                    <tr key={a.agent_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-navy-900">{a.full_name}</div>
                        <div className="text-xs text-slate-500">
                          {a.employee_code} • {a.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-slate-800">{a.branch_name}</div>
                        <div className="text-slate-500">{a.branch_city}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{a.vehicle_type}</div>
                        <div className="font-mono text-slate-500">{a.vehicle_number}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-semibold text-navy-900">{a.active_assignments} active</span> •{' '}
                        <span className="text-emerald-700">{a.completed_assignments} completed</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            a.availability_status === 'Available'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : a.availability_status === 'On Delivery'
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {a.availability_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openEdit(a)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                        >
                          <Edit2 className="h-4 w-4" />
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900">
                {editing ? `Edit Agent: ${editing.full_name}` : 'Add New Delivery Agent'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {!editing && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                      <input
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        maxLength={10}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                      <input
                        type="password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        minLength={6}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Employee Code</label>
                    <input
                      value={form.employee_code}
                      onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
                      placeholder="EMP-IND-109"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      required
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Branch</label>
                  <select
                    value={form.branch_id}
                    onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    required
                  >
                    {branches.map((b) => (
                      <option key={b.branch_id} value={b.branch_id}>
                        {b.city} ({b.branch_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
                  <select
                    value={form.vehicle_type}
                    onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Bike">Bike</option>
                    <option value="Scooter">Scooter</option>
                    <option value="Van">Van</option>
                    <option value="Mini Truck">Mini Truck</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Number</label>
                  <input
                    value={form.vehicle_number}
                    onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                    placeholder="MP09AB1234"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    required
                  />
                </div>
                {editing && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Availability</label>
                    <select
                      value={form.availability_status}
                      onChange={(e) => setForm({ ...form, availability_status: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="Available">Available</option>
                      <option value="On Delivery">On Delivery</option>
                      <option value="Off Duty">Off Duty</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-navy-900 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
