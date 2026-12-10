import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, MapPin, Package, Calendar, ArrowRight } from 'lucide-react';
import api from '../../api/client';
import { PublicNavbar } from '../../components/PublicNavbar';
import { StatusBadge } from '../../components/StatusBadge';
import { TrackingTimeline } from '../../components/TrackingTimeline';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

export function TrackCourierPage({ embedded = false }) {
  const { trackingNumber: paramTracking } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(paramTracking || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTracking = useCallback(async (trk) => {
    const cleaned = String(trk || '').trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/public/track/${encodeURIComponent(cleaned)}`);
      setData(res.data);
    } catch (err) {
      setData(null);
      setError(err.response?.data?.message || 'Unable to find shipment with that tracking number.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramTracking) {
      setQuery(paramTracking.toUpperCase());
      fetchTracking(paramTracking);
    }
  }, [paramTracking, fetchTracking]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    if (embedded) {
      fetchTracking(cleaned);
    } else {
      navigate(`/track/${cleaned}`);
    }
  };

  const content = (
    <div className={embedded ? 'space-y-6' : 'max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6'}>
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-navy-900">Waybill Lookup</h2>
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Privacy-Protected Public View
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Waybill # (e.g. CF260710100001)"
              className="w-full pl-9 pr-4 py-2.5 border border-slate-300 rounded-md font-mono text-sm focus:outline-none focus:border-navy-800"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-md bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold uppercase tracking-wider disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Track'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500 items-center">
          <span className="font-mono uppercase">Samples:</span>
          {['CF260710100001', 'CF261201100019', 'CF261205100023', 'CF261209100030'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                fetchTracking(sample);
              }}
              className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:border-navy-400 text-navy-900 font-mono"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingSpinner label="Querying shipment timeline..." />}

      {error && !loading && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4 text-sm font-medium">
          {error}
        </div>
      )}

      {data && !loading && (
        <div className="space-y-5">
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-navy-900 text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-navy-300">
                  Waybill Number
                </p>
                <h3 className="text-xl font-bold font-mono tracking-tight">
                  {data.shipment.tracking_number}
                </h3>
              </div>
              <StatusBadge status={data.shipment.current_status} />
            </div>

            <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  Route
                </div>
                <p className="mt-1.5 text-sm font-bold text-navy-900 flex items-center gap-1.5 flex-wrap">
                  <span>{data.shipment.sender_city} ({data.shipment.sender_pincode})</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <span>{data.shipment.receiver_city} ({data.shipment.receiver_pincode})</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {data.shipment.origin_branch_name} → {data.shipment.destination_branch_name}
                </p>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <Package className="h-3.5 w-3.5" />
                  Parcel
                </div>
                <p className="mt-1.5 text-sm font-bold text-navy-900 tabular-nums">
                  {data.shipment.parcel_type} · {data.shipment.weight_kg} kg
                </p>
                <p className="text-xs text-slate-500 mt-1">{data.shipment.delivery_type} Service</p>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  Schedule
                </div>
                <p className="mt-1.5 text-sm font-bold text-navy-900 tabular-nums">
                  Est: {formatDate(data.shipment.estimated_delivery_date)}
                </p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {data.shipment.actual_delivery_date
                    ? `Delivered: ${formatDate(data.shipment.actual_delivery_date)}`
                    : `Booked: ${formatDate(data.shipment.booking_date)}`}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-6">
            <h4 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-5">
              Transit Event Log
            </h4>
            <TrackingTimeline history={data.tracking_history} />
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex flex-col">
      <PublicNavbar />
      {content}
    </div>
  );
}
