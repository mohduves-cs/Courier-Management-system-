import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    address: '',
    city: '',
    state: 'Madhya Pradesh',
    pincode: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to CourierFlow.');
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] bg-ledger-grid flex flex-col">
      <PublicNavbar />
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-lg w-full bg-white rounded-lg border border-slate-300 shadow-sm p-6 sm:p-7">
          <div className="border-b border-slate-100 pb-4 mb-5">
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
              Customer Onboarding
            </p>
            <h1 className="text-lg font-bold text-navy-900 mt-0.5">Open a CourierFlow Account</h1>
          </div>

          {error && (
            <div className="mb-4 p-2.5 rounded-md bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Full Name</label>
                <input
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Aarav Sharma"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Mobile (10 digits)</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="9826012345"
                  maxLength={10}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="aarav@example.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Password (6+ chars)</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  minLength={6}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Street Address</label>
              <input
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="104 Silver Arc, New Palasia"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-navy-800"
                required
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">City</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Indore"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">State</label>
                <input
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="Madhya Pradesh"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">PIN Code</label>
                <input
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  placeholder="452001"
                  maxLength={6}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-sm focus:outline-none focus:border-navy-800"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-md bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-navy-900 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
