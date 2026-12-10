import { CheckCircle2, Clock, MapPin, Truck, XCircle, AlertOctagon } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

function getStepIcon(status) {
  switch (status) {
    case 'Delivered':
      return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    case 'Cancelled':
      return <XCircle className="h-5 w-5 text-rose-600" />;
    case 'Delivery Failed':
      return <AlertOctagon className="h-5 w-5 text-red-600" />;
    case 'Out for Delivery':
    case 'In Transit':
      return <Truck className="h-5 w-5 text-navy-700" />;
    default:
      return <Clock className="h-5 w-5 text-navy-600" />;
  }
}

export function TrackingTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No tracking history recorded yet.</p>;
  }

  return (
    <ol className="relative border-l-2 border-slate-200 ml-3 space-y-6">
      {history.map((item, idx) => {
        const isLast = idx === history.length - 1;
        return (
          <li key={item.tracking_id || idx} className="ml-6">
            <span
              className={`absolute -left-3.5 flex items-center justify-center w-7 h-7 rounded-full ring-4 ring-white ${
                isLast ? 'bg-navy-100 border border-navy-300' : 'bg-slate-100 border border-slate-300'
              }`}
            >
              {getStepIcon(item.status)}
            </span>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-navy-900">{item.status}</span>
                <span className="text-xs font-medium text-slate-500">
                  {formatDateTime(item.event_time)}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>{item.location}</span>
              </div>
              {item.remarks && <p className="mt-1.5 text-xs text-slate-600">{item.remarks}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
