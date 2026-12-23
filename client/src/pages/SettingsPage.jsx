import { useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || '');
  const [weeklyGoal, setWeeklyGoal] = useState(user?.weeklyGoal ?? 5);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    const goalNum = Number(weeklyGoal);
    if (!Number.isInteger(goalNum) || goalNum < 1 || goalNum > 100) {
      setError('Weekly goal must be a whole number between 1 and 100.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        targetRole: targetRole.trim(),
        weeklyGoal: goalNum,
      });
      toast.success('Profile settings updated');
    } catch (err) {
      setError(err.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Personalize your profile and weekly application target.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="settings-email" className="mb-1 block text-xs font-medium text-slate-700">
            Email Address
          </label>
          <input
            id="settings-email"
            type="email"
            className="input-field"
            value={user?.email || ''}
            disabled
          />
          <p className="mt-1 text-xs text-slate-400">Your account email cannot be changed.</p>
        </div>

        <div>
          <label htmlFor="settings-name" className="mb-1 block text-xs font-medium text-slate-700">
            Full Name
          </label>
          <input
            id="settings-name"
            type="text"
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="settings-role" className="mb-1 block text-xs font-medium text-slate-700">
            Target Role
          </label>
          <input
            id="settings-role"
            type="text"
            className="input-field"
            placeholder="e.g. Full-Stack Engineer (MERN)"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="settings-goal" className="mb-1 block text-xs font-medium text-slate-700">
            Weekly Application Goal
          </label>
          <input
            id="settings-goal"
            type="number"
            min="1"
            max="100"
            className="input-field max-w-[160px]"
            value={weeklyGoal}
            onChange={(e) => setWeeklyGoal(e.target.value)}
          />
          <p className="mt-1 text-xs text-slate-400">
            Displayed as a progress bar on your dashboard.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
