import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import api from '../../api/client';
import { PublicNavbar } from '../../components/PublicNavbar';
import { formatINR, formatDate } from '../../utils/formatters';

export function HomePage() {
  const [trackingInput, setTrackingInput] = useState('');
  const [branches, setBranches] = useState([]);
  const [originId, setOriginId] = useState('');
  const [destId, setDestId] = useState('');
  const [deliveryType, setDeliveryType] = useState('Standard');
  const [weightKg, setWeightKg] = useState('2.0');
  const [quote, setQuote] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/public/branches')
      .then((res) => {
        const list = res.data.branches || [];
        setBranches(list);
        if (list.length >= 2) {
          setOriginId(String(list[0].branch_id));
          setDestId(String(list[1].branch_id));
        } else if (list.length === 1) {
          setOriginId(String(list[0].branch_id));
          setDestId(String(list[0].branch_id));
        }
      })
      .catch(() => {});
  }, []);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackingInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${cleaned}`);
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setCalcError('');
    setCalcLoading(true);
    try {
      const { data } = await api.post('/public/calculate-rate', {
        origin_branch_id: Number(originId),
        destination_branch_id: Number(destId),
        delivery_type: deliveryType,
        weight_kg: Number(weightKg),
      });
      setQuote(data);
    } catch (err) {
      setQuote(null);
      setCalcError(err.response?.data?.message || 'Unable to calculate shipping rate.');
    } finally {
      setCalcLoading(false);
    }
  };

  const lifecycleSteps = [
    'Booked',
    'Picked Up',
    'In Transit',
    'Arrived at Hub',
    'Out for Delivery',
    'Delivered',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8] text-navy-900">
      <PublicNavbar />

      {/* Main Dispatch Workspace */}
      <section className="bg-white border-b border-slate-200 bg-ledger-grid">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid lg:grid-cols-12 gap-10 items-start">
          {/* Left: Editorial Headline & Waybill Lookup */}
          <div className="lg:col-span-7 space-y-7">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                <span>5 Regional Hubs • Indore · Ujjain · Bhopal · Mumbai · Delhi</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-navy-900 leading-[1.15]">
                Precision parcel dispatch &amp; waybill tracking.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                Book inter-city couriers, compute zone-based INR tariffs, and trace every handoff
                across India from pickup to doorstep confirmation.
              </p>
            </div>

            {/* Minimal Waybill Search Box */}
            <div className="bg-white border border-slate-300 rounded-lg p-4 shadow-sm max-w-xl">
              <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="hero-track"
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder="Waybill # e.g. CF260710100001"
                    className="w-full pl-9 pr-3 py-2.5 rounded-md border border-slate-200 bg-slate-50 focus:bg-white font-mono text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-navy-800"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold tracking-wide uppercase transition-colors shrink-0"
                >
                  Track
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span className="font-mono uppercase tracking-wider">Samples:</span>
                {['CF260710100001', 'CF261201100019', 'CF261209100030'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setTrackingInput(code)}
                    className="font-mono px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:border-navy-400 hover:text-navy-900 transition-colors"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Minimal 6-Step Technical Stepper */}
            <div className="pt-2">
              <p className="text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-3">
                Verified Shipment Lifecycle
              </p>
              <div className="flex flex-wrap items-center gap-y-2 text-xs">
                {lifecycleSteps.map((step, i) => (
                  <div key={step} className="flex items-center">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-white font-medium text-navy-900">
                      <span className="font-mono text-[10px] text-slate-400">0{i + 1}</span>
                      {step}
                    </span>
                    {i < lifecycleSteps.length - 1 && (
                      <span className="mx-1.5 text-slate-300 font-mono">—</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Tariff Slip Widget */}
          <div className="lg:col-span-5 bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-navy-900 text-white flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest">Tariff Estimator</span>
              <span className="text-[11px] font-mono text-navy-200">INR / KG</span>
            </div>

            <form onSubmit={handleCalculate} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                    Origin Hub
                  </label>
                  <select
                    value={originId}
                    onChange={(e) => setOriginId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:border-navy-800"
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
                  <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                    Destination Hub
                  </label>
                  <select
                    value={destId}
                    onChange={(e) => setDestId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:border-navy-800"
                    required
                  >
                    {branches.map((b) => (
                      <option key={b.branch_id} value={b.branch_id}>
                        {b.city} ({b.branch_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                    Service
                  </label>
                  <select
                    value={deliveryType}
                    onChange={(e) => setDeliveryType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:border-navy-800"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Express">Express</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="500"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono tabular-nums focus:outline-none focus:border-navy-800"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={calcLoading || branches.length === 0}
                className="w-full py-2.5 rounded-md bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                {calcLoading ? 'Calculating...' : 'Calculate Tariff'}
              </button>

              {calcError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {calcError}
                </p>
              )}

              {quote && (
                <div className="pt-3 border-t border-dashed border-slate-300 space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Zone / Service</span>
                    <span className="font-mono font-medium text-navy-900">
                      {quote.zone_type} · {quote.delivery_type}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Est. Arrival</span>
                    <span className="font-mono text-navy-900">
                      {formatDate(quote.estimated_delivery_date)} ({quote.estimated_days}d)
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                    <span className="font-semibold text-navy-900 uppercase font-mono">Total Fare</span>
                    <span className="text-lg font-bold font-mono text-navy-900">
                      {formatINR(quote.total_charge)}
                    </span>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* Hairline Hubs Directory */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-slate-500">
              Branch Network
            </p>
            <h2 className="text-lg font-bold text-navy-900 mt-0.5">Active Operational Hubs</h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link to="/register" className="inline-flex items-center gap-1 text-navy-900 hover:underline">
              Book a Shipment <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/login" className="text-slate-600 hover:text-navy-900">
              Portal Sign In
            </Link>
          </div>
        </div>

        {branches.length > 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid sm:grid-cols-2 lg:grid-cols-5 overflow-hidden">
            {branches.map((b) => (
              <div key={b.branch_id} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span className="font-semibold text-navy-800">{b.branch_code}</span>
                    <span>{b.pincode}</span>
                  </div>
                  <h3 className="text-sm font-bold text-navy-900 mt-1.5">{b.city}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{b.branch_name}</p>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-100">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{b.state}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-xs font-mono text-slate-500">
            Connect database to load active operational branches.
          </div>
        )}
      </section>

      <footer className="mt-auto bg-white border-t border-slate-200 py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-mono">COURIERFLOW · RELATIONAL COURIER DISPATCH SYSTEM</span>
          <div className="flex gap-5 font-medium">
            <Link to="/track" className="hover:text-navy-900">Track Waybill</Link>
            <Link to="/login" className="hover:text-navy-900">Sign In</Link>
            <Link to="/register" className="hover:text-navy-900">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
