import { useEffect, useState } from 'react';
import { Building2, Copy, HardDrive, KeyRound, Shield, Trash2, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatFileSize } from '../utils/formatters.js';

export function Admin() {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [households, setHouseholds] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);

  const [hhName, setHhName] = useState('');
  const [hhDesc, setHhDesc] = useState('');

  const [memberName, setMemberName] = useState('');
  const [memberMobile, setMemberMobile] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [memberHousehold, setMemberHousehold] = useState('');
  const [memberRole, setMemberRole] = useState('member');

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/overview');
      setHouseholds(res.data.households || []);
      setUsers(res.data.users || []);
      if (!memberHousehold && res.data.households?.[0]) {
        setMemberHousehold(res.data.households[0]._id);
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleAddHousehold = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/admin/households', { name: hhName, description: hhDesc });
      setHhName('');
      setHhDesc('');
      await loadOverview();
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not create household.');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError('');
    setCopied(false);
    try {
      const payload = {
        name: memberName,
        mobile: memberMobile,
        householdId: memberHousehold,
        role: memberRole,
      };
      if (memberPassword.trim()) {
        payload.password = memberPassword.trim();
      }

      const res = await api.post('/api/admin/users', payload);
      setTempPasswordInfo({
        name: res.data.user.name,
        mobile: res.data.user.mobile,
        password: res.data.temporaryPassword,
      });
      setMemberName('');
      setMemberMobile('');
      setMemberPassword('');
      await loadOverview();
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not add member.');
    }
  };

  const handleResetPassword = async (userObj) => {
    setError('');
    setCopied(false);
    try {
      const res = await api.post(`/api/admin/users/${userObj._id}/reset-password`);
      setTempPasswordInfo({
        name: userObj.name,
        mobile: userObj.mobile,
        password: res.data.temporaryPassword,
      });
      await loadOverview();
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not reset password.');
    }
  };

  const handleDeleteMember = async (userObj) => {
    if (!window.confirm(t('admin.confirmDeleteMember', { name: userObj.name, mobile: userObj.mobile }))) {
      return;
    }
    setError('');
    try {
      await api.delete(`/api/admin/users/${userObj._id}`);
      await loadOverview();
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not remove member.');
    }
  };

  const handleCopyCredentials = async () => {
    if (!tempPasswordInfo) return;
    const text = `Kelaginamani Family Vault Login\nMobile: ${tempPasswordInfo.mobile}\nTemporary Password: ${tempPasswordInfo.password}`;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3 py-5 sm:px-4 sm:py-6">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#1F2A5C] px-3.5 py-1 text-sm font-bold text-[#C8A24A]">
          <Shield className="h-4 w-4" />
          <span>Admin</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#1F2A5C] sm:text-3xl">{t('admin.title')}</h1>
        <p className="mt-1 text-base text-slate-700">{t('admin.subtitle')}</p>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 font-bold text-rose-900">
          {error}
        </div>
      )}

      {tempPasswordInfo && (
        <div className="rounded-2xl border-2 border-[#C8A24A] bg-[#FFF8E6] p-5 shadow-sm">
          <div className="font-bold text-[#1F2A5C]">
            {t('admin.tempPasswordNotice', { name: tempPasswordInfo.name })}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="max-w-full break-all rounded-xl bg-[#1F2A5C] px-4 py-2 font-mono text-lg font-bold tracking-wider text-[#C8A24A] sm:text-xl">
              {tempPasswordInfo.password}
            </div>
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="touch-target inline-flex items-center gap-2 rounded-xl border-2 border-[#1F2A5C] bg-white px-4 py-2.5 text-sm font-bold text-[#1F2A5C]"
            >
              <Copy className="h-4 w-4" />
              <span>{copied ? 'Copied!' : 'Copy Details'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Storage used per household */}
      <section className="rounded-3xl border-2 border-[#E7DEC8] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-[#1F2A5C] sm:text-2xl">
          <HardDrive className="h-6 w-6 text-[#C8A24A]" />
          <span>{t('admin.storageTitle')}</span>
        </h2>

        {loading ? (
          <p>{t('common.loading')}</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {households.map((h) => (
              <div key={h._id} className="rounded-2xl border border-slate-200 bg-[#FBF8F1] p-4">
                <div className="font-display text-lg font-bold text-[#1F2A5C]">{h.name}</div>
                <div className="mt-1 text-2xl font-bold text-[#1F2A5C]">{formatFileSize(h.storageBytes)}</div>
                <div className="mt-1 text-sm text-slate-600">
                  {t('admin.membersCount', { count: h.memberCount })} •{' '}
                  {t('admin.docsCount', { count: h.documentCount })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Household & Add Member */}
      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleAddHousehold} className="space-y-4 rounded-3xl border-2 border-[#E7DEC8] bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#1F2A5C] sm:text-2xl">
            <Building2 className="h-6 w-6 text-[#C8A24A]" />
            <span>{t('admin.addHouseholdTitle')}</span>
          </h2>
          <input
            type="text"
            required
            value={hhName}
            onChange={(e) => setHhName(e.target.value)}
            placeholder={t('admin.householdName')}
            className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-base"
          />
          <input
            type="text"
            value={hhDesc}
            onChange={(e) => setHhDesc(e.target.value)}
            placeholder={t('admin.householdDesc')}
            className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-base"
          />
          <button
            type="submit"
            className="touch-target min-h-[56px] w-full rounded-xl bg-[#1F2A5C] px-5 py-3 text-lg font-bold text-white"
          >
            {t('admin.addHouseholdBtn')}
          </button>
        </form>

        <form onSubmit={handleAddMember} className="space-y-4 rounded-3xl border-2 border-[#E7DEC8] bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#1F2A5C] sm:text-2xl">
            <UserPlus className="h-6 w-6 text-[#C8A24A]" />
            <span>{t('admin.addMemberTitle')}</span>
          </h2>
          <input
            type="text"
            required
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder={t('admin.memberName')}
            className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-base"
          />
          <input
            type="tel"
            inputMode="numeric"
            required
            value={memberMobile}
            onChange={(e) => setMemberMobile(e.target.value)}
            placeholder={t('admin.memberMobile')}
            className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-base"
          />
          <input
            type="text"
            value={memberPassword}
            onChange={(e) => setMemberPassword(e.target.value)}
            placeholder={t('admin.memberPassword')}
            className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-base"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={memberHousehold}
              onChange={(e) => setMemberHousehold(e.target.value)}
              className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-3 text-base"
            >
              {households.map((h) => (
                <option key={h._id} value={h._id}>
                  {h.name}
                </option>
              ))}
            </select>
            <select
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-3 text-base"
            >
              <option value="member">Member</option>
              <option value="head">Household Head</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button
            type="submit"
            className="touch-target min-h-[56px] w-full rounded-xl bg-[#1F2A5C] px-5 py-3 text-lg font-bold text-white"
          >
            {t('admin.addMemberBtn')}
          </button>
        </form>
      </div>

      {/* Members list */}
      <section className="rounded-3xl border-2 border-[#E7DEC8] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-display text-xl font-bold text-[#1F2A5C] sm:text-2xl">{t('admin.membersListTitle')}</h2>
        <div className="space-y-3">
          {users.map((u) => {
            const isSelf = currentUser && String(currentUser._id) === String(u._id);
            return (
              <div
                key={u._id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#FBF8F1] p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#1F2A5C]">
                    {u.name} <span className="text-sm font-normal text-slate-600">({u.role})</span>
                  </div>
                  <div className="text-sm text-slate-600">
                    {u.mobile} • {u.householdId?.name || '—'}
                  </div>
                  {u.mustChangePassword && (
                    <span className="mt-1 inline-block rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      {t('admin.mustChangeBadge')}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleResetPassword(u)}
                    className="touch-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#1F2A5C] bg-white px-4 py-2.5 text-sm font-bold text-[#1F2A5C] hover:bg-[#1F2A5C] hover:text-white sm:flex-none"
                  >
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>{t('admin.resetPasswordBtn')}</span>
                  </button>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(u)}
                      className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-800 hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      <span>{t('admin.deleteMemberBtn')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
