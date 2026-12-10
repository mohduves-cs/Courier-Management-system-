import { useState, useEffect, useCallback } from 'react';
import { Search, UserPlus, RefreshCw, Eye, Download, X } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { TrackingTimeline } from '../../components/TrackingTimeline';
import {
  formatINR,
  formatDate,
  ALL_SHIPMENT_STATUSES,
  VALID_TRANSITIONS,
  downloadReceipt,
} from '../../utils/formatters';

export function ManageCouriersPage() {
  const toast = useToast();
  const [shipments, setShipments] = useState([]);
  const [branches, setBranches] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [deliveryType, setDeliveryType] = useState('');
  const [branchId, setBranchId] = useState('');

  // Modals
  const [detailShipment, setDetailShipment] = useState(null);
  const [detailHistory, setDetailHistory] = useState([]);

  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusLocation, setStatusLocation] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadCouriers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/couriers', {
        params: { q, status, delivery_type: deliveryType, branch_id: branchId },
      });
      setShipments(data.shipments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load couriers.');
    } finally {
      setLoading(false);
    }
  }, [q, status, deliveryType, branchId, toast]);

  useEffect(() => {
    loadCouriers();
  }, [loadCouriers]);

  useEffect(() => {
    api.get('/public/branches').then((res) => setBranches(res.data.branches || []));
    api.get('/admin/agents').then((res) => setAgents(res.data.agents || []));
  }, []);

  const openDetailModal = async (shipmentId) => {
    try {
      const { data } = await api.get(`/shipments/${shipmentId}`);
      setDetailShipment(data.shipment);
      setDetailHistory(data.tracking_history || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load courier details.');
    }
  };

  const openAssignModal = (s) => {
    setAssignTarget(s);
    const preferred =
      agents.find((a) => Number(a.branch_id) === Number(s.destination_branch_id)) || agents[0];
    setSelectedAgentId(preferred ? String(preferred.agent_id) : '');
    setAssignNotes('');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedAgentId) return;
    setAssigning(true);
    try {
      const { data } = await api.post(`/admin/couriers/${assignTarget.shipment_id}/assign`, {
        agent_id: Number(selectedAgentId),
        notes: assignNotes,
      });
      toast.success(data.message);
      setAssignTarget(null);
      loadCouriers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    } finally {
      setAssigning(false);
    }
  };

  const openStatusModal = (s) => {
    const allowed = VALID_TRANSITIONS[s.current_status] || [];
    setStatusTarget(s);
    setNextStatus(allowed[0] || '');
    setStatusLocation(s.destination_branch_name || s.status_location);
    setStatusRemarks('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusTarget || !nextStatus) return;
    setUpdatingStatus(true);
    try {
      const { data } = await api.patch(`/shipments/${statusTarget.shipment_id}/status`, {
        status: nextStatus,
        location: statusLocation,
        remarks: statusRemarks,
      });
      toast.success(data.message);
      setStatusTarget(null);
      loadCouriers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <DashboardLayout title="Manage Couriers">
      <div className="space-y-5">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tracking #, customer, receiver, city..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="">All Statuses</option>
            {ALL_SHIPMENT_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select
            value={deliveryType}
            onChange={(e) => setDeliveryType(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="">All Service Types</option>
            <option value="Standard">Standard</option>
            <option value="Express">Express</option>
          </select>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.branch_id} value={b.branch_id}>
                {b.city} ({b.branch_code})
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading couriers..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Tracking #</th>
                    <th className="px-4 py-3">Customer / Receiver</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Assigned Agent</th>
                    <th className="px-4 py-3">Charge & Pay</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {shipments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No couriers match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    shipments.map((s) => {
                      const canMutate = !['Delivered', 'Cancelled'].includes(s.current_status);
                      return (
                        <tr key={s.shipment_id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-mono font-semibold text-navy-900">{s.tracking_number}</div>
                            <div className="text-xs text-slate-500">{formatDate(s.booking_date)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">{s.customer_name}</div>
                            <div className="text-xs text-slate-500">To: {s.receiver_name}</div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div>{s.origin_city} → {s.destination_city}</div>
                            <div className="text-slate-500">{s.delivery_type} • {s.weight_kg} kg</div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {s.assigned_agent_name ? (
                              <div>
                                <div className="font-semibold text-navy-900">{s.assigned_agent_name}</div>
                                <div className="text-slate-500">{s.assigned_agent_code}</div>
                              </div>
                            ) : (
                              <span className="text-amber-700 font-medium">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-navy-900">{formatINR(s.shipping_charge)}</div>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span className="text-xs text-slate-500">{s.payment_method}</span>
                              <StatusBadge status={s.payment_status} type="payment" />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={s.current_status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => openDetailModal(s.shipment_id)}
                                title="View Details"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => downloadReceipt(s)}
                                title="Download Receipt"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                              {canMutate && (
                                <>
                                  <button
                                    onClick={() => openAssignModal(s)}
                                    title="Assign Delivery Agent"
                                    className="p-1.5 rounded-lg border border-navy-200 bg-navy-50 hover:bg-navy-100 text-navy-900"
                                  >
                                    <UserPlus className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => openStatusModal(s)}
                                    title="Update Status"
                                    className="p-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900"
                                  >
                                    <RefreshCw className="h-4 w-4" />
                                  </button>
                                </>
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

      {/* Assign Agent Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900">
                Assign Delivery Agent ({assignTarget.tracking_number})
              </h3>
              <button onClick={() => setAssignTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Agent (Destination: {assignTarget.destination_city})
                </label>
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  required
                >
                  {agents.map((a) => (
                    <option key={a.agent_id} value={a.agent_id}>
                      {a.full_name} ({a.branch_city} • {a.employee_code} • {a.availability_status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Notes</label>
                <input
                  type="text"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="e.g. Priority delivery before 6 PM"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="px-4 py-2 rounded-lg bg-navy-900 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {assigning ? 'Assigning...' : 'Assign Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {statusTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900">
                Update Status ({statusTarget.tracking_number})
              </h3>
              <button onClick={() => setStatusTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Current status: <strong>{statusTarget.current_status}</strong>
            </p>
            <form onSubmit={handleStatusSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Next Valid Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  required
                >
                  {(VALID_TRANSITIONS[statusTarget.current_status] || []).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                <input
                  type="text"
                  value={statusLocation}
                  onChange={(e) => setStatusLocation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={statusRemarks}
                  onChange={(e) => setStatusRemarks(e.target.value)}
                  placeholder="Enter transit or delivery remarks"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingStatus}
                  className="px-4 py-2 rounded-lg bg-navy-900 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {updatingStatus ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold font-mono text-navy-900">
                  {detailShipment.tracking_number}
                </h3>
                <p className="text-xs text-slate-500">
                  Customer: {detailShipment.customer_name} ({detailShipment.customer_email})
                </p>
              </div>
              <button onClick={() => setDetailShipment(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="font-bold text-slate-500 uppercase mb-1">Sender</p>
                <p className="font-semibold text-navy-900">{detailShipment.sender_name}</p>
                <p>{detailShipment.sender_address}</p>
                <p>{detailShipment.sender_city}, {detailShipment.sender_state} - {detailShipment.sender_pincode}</p>
                <p className="mt-1">Phone: {detailShipment.sender_phone}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="font-bold text-slate-500 uppercase mb-1">Receiver</p>
                <p className="font-semibold text-navy-900">{detailShipment.receiver_name}</p>
                <p>{detailShipment.receiver_address}</p>
                <p>{detailShipment.receiver_city}, {detailShipment.receiver_state} - {detailShipment.receiver_pincode}</p>
                <p className="mt-1">Phone: {detailShipment.receiver_phone}</p>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold text-navy-900 mb-3">Tracking History</h4>
              <TrackingTimeline history={detailHistory} />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
