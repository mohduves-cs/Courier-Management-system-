import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Building2, X } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const EMPTY_FORM = {
  branch_code: '',
  branch_name: '',
  city: '',
  state: '',
  pincode: '',
  address: '',
  contact_phone: '',
  is_active: true,
};

export function ManageBranchesPage() {
  const toast = useToast();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/branches');
      setBranches(data.branches || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load branches.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      branch_code: b.branch_code,
      branch_name: b.branch_name,
      city: b.city,
      state: b.state,
      pincode: b.pincode,
      address: b.address,
      contact_phone: b.contact_phone,
      is_active: Boolean(b.is_active),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/branches/${editing.branch_id}`, form);
        toast.success('Branch updated successfully.');
      } else {
        await api.post('/admin/branches', form);
        toast.success('Branch created successfully.');
      }
      setModalOpen(false);
      loadBranches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save branch.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Manage Branches">
      <div className="space-y-5">
        <div className="flex justify-end">
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add New Branch
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading branches..." />
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((b) => (
              <div key={b.branch_id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-navy-50 text-navy-900">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-navy-800">{b.branch_code}</span>
                      <h3 className="text-base font-bold text-navy-900">{b.branch_name}</h3>
                    </div>
                  </div>
                  <button
                    onClick={() => openEdit(b)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                    title="Edit Branch"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <p>{b.address}</p>
                  <p className="font-medium text-slate-800">
                    {b.city}, {b.state} - {b.pincode}
                  </p>
                  <p>Phone: {b.contact_phone}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-3 text-center text-xs">
                  <div>
                    <div className="font-bold text-navy-900">{b.outgoing_count}</div>
                    <div className="text-slate-500">Outgoing</div>
                  </div>
                  <div>
                    <div className="font-bold text-navy-900">{b.incoming_count}</div>
                    <div className="text-slate-500">Incoming</div>
                  </div>
                  <div>
                    <div className="font-bold text-navy-900">{b.agent_count}</div>
                    <div className="text-slate-500">Agents</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900">
                {editing ? `Edit Branch (${editing.branch_code})` : 'Add New Branch'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Branch Code</label>
                  <input
                    value={form.branch_code}
                    onChange={(e) => setForm({ ...form, branch_code: e.target.value })}
                    disabled={Boolean(editing)}
                    placeholder="PUNE-01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    value={form.contact_phone}
                    onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                    placeholder="02024567890"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Branch Name</label>
                <input
                  value={form.branch_name}
                  onChange={(e) => setForm({ ...form, branch_name: e.target.value })}
                  placeholder="Pune Deccan Hub"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                  <input
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    maxLength={6}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    required
                  />
                </div>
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
                  {saving ? 'Saving...' : editing ? 'Update Branch' : 'Create Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
