import { STATUS_COLORS, PAYMENT_STATUS_COLORS } from '../utils/formatters';

export function StatusBadge({ status, type = 'shipment' }) {
  const palette = type === 'payment' ? PAYMENT_STATUS_COLORS : STATUS_COLORS;
  const classes = palette[status] || 'bg-slate-100 text-slate-800 border-slate-300';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium uppercase tracking-wide border whitespace-nowrap ${classes}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75" />
      {status}
    </span>
  );
}
