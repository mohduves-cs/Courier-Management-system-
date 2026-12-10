import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Phone, MapPin } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR, formatDate } from '../../utils/formatters';

export function AssignedDeliveriesPage() {
  const toast = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/agent/deliveries', { params: { q, status } });
      setDeliveries(data.deliveries || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load assigned deliveries.');
    } finally {
      setLoading(false);
    }
  }, [q, status, toast]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  return (
    <DashboardLayout title="Assigned Deliveries">
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tracking #, receiver, city..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="">All Active Statuses</option>
            <option value="Booked">Booked</option>
            <option value="Picked Up">Picked Up</option>
            <option value="In Transit">In Transit</option>
            <option value="Arrived at Destination">Arrived at Destination</option>
            <option value="Out for Delivery">Out for Delivery</option>
            <option value="Delivery Failed">Delivery Failed</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading assigned deliveries..." />
        ) : deliveries.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            No matching active deliveries found.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {deliveries.map((d) => (
              <div key={d.shipment_id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-base text-navy-900">
                      {d.tracking_number}
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {d.parcel_type} • {d.weight_kg} kg • {d.delivery_type}
                    </p>
                  </div>
                  <StatusBadge status={d.current_status} />
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <p className="font-semibold text-navy-900">{d.receiver_name}</p>
                  <p className="text-slate-600 flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      {d.receiver_address}, {d.receiver_city}, {d.receiver_state} - {d.receiver_pincode}
                    </span>
                  </p>
                  <p className="text-slate-600 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>{d.receiver_phone}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <div>
                    <span className="text-slate-500">Est: {formatDate(d.estimated_delivery_date)}</span>
                    {d.payment_method === 'COD' && d.payment_status === 'Pending' && (
                      <span className="ml-2 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                        COD: {formatINR(d.shipping_charge)}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/agent/update-status?shipmentId=${d.shipment_id}`}
                    className="px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold"
                  >
                    Update Status
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
