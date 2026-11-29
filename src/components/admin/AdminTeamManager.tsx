'use client';

import React, { useState, useTransition } from 'react';
import {
  createAdminAccountAction,
  initiateAdminPasswordResetAction,
  toggleAdminActiveAction,
  updateAdminPermissionsAction,
} from '@/actions/admin';
import {
  ADMIN_MODULES,
  ASSIGNABLE_ADMIN_MODULE_IDS,
  ASSIGNABLE_ADMIN_ROLES,
  AdminModuleId,
  isSuperAdminRole,
} from '@/lib/admin/permissions';
import type { SafeAdminAccountDto } from '@/lib/admin/admin-accounts-service';
import { Button } from '@/components/ui/atoms';
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  Power,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';

interface AdminTeamManagerProps {
  currentAdminId: string;
  initialAdmins: SafeAdminAccountDto[];
  adminActivityLogs: any[];
}

export function AdminTeamManager({
  currentAdminId,
  initialAdmins,
  adminActivityLogs,
}: AdminTeamManagerProps) {
  const [admins, setAdmins] = useState<SafeAdminAccountDto[]>(initialAdmins);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [adminRole, setAdminRole] = useState<string>('ADMIN');
  const [selectedPermissions, setSelectedPermissions] = useState<AdminModuleId[]>([
    'overview',
    'verification',
    'reports',
  ]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [issuedInvite, setIssuedInvite] = useState<{
    email: string;
    token: string;
    setupPath: string;
    kind: 'invite' | 'reset';
  } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const [editingAdmin, setEditingAdmin] = useState<SafeAdminAccountDto | null>(null);
  const [editRole, setEditRole] = useState('ADMIN');
  const [editPermissions, setEditPermissions] = useState<AdminModuleId[]>([]);

  const [isPending, startTransition] = useTransition();

  const togglePermission = (
    list: AdminModuleId[],
    setter: (next: AdminModuleId[]) => void,
    moduleId: AdminModuleId
  ) => {
    if (list.includes(moduleId)) {
      setter(list.filter((id) => id !== moduleId));
    } else {
      setter([...list, moduleId]);
    }
  };

  const handleCreateAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIssuedInvite(null);

    startTransition(async () => {
      const res = await createAdminAccountAction({
        name,
        email,
        adminRole,
        permissions: selectedPermissions,
      });

      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }

      if (res?.admin) {
        setAdmins((prev) => [...prev, res.admin!]);
      }

      setFeedback({
        type: 'success',
        text: `Administrator account created for ${email}. Share the one-time setup link securely.`,
      });

      if (res?.inviteToken && res?.setupPath) {
        setIssuedInvite({
          email,
          token: res.inviteToken,
          setupPath: res.setupPath,
          kind: 'invite',
        });
      }

      setName('');
      setEmail('');
      setAdminRole('ADMIN');
    });
  };

  const handleToggleActive = (target: SafeAdminAccountDto) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleAdminActiveAction({
        targetUserId: target.id,
        isActive: !target.isActive,
      });
      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      if (res?.admin) {
        setAdmins((prev) => prev.map((a) => (a.id === target.id ? res.admin! : a)));
        setFeedback({
          type: 'success',
          text: `${target.name} is now ${res.admin.isActive ? 'active' : 'deactivated'}.`,
        });
      }
    });
  };

  const handleInitiateReset = (target: SafeAdminAccountDto) => {
    setFeedback(null);
    setIssuedInvite(null);
    startTransition(async () => {
      const res = await initiateAdminPasswordResetAction(target.id);
      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      if (res?.resetToken && res?.setupPath) {
        setIssuedInvite({
          email: target.email,
          token: res.resetToken,
          setupPath: res.setupPath,
          kind: 'reset',
        });
        setFeedback({
          type: 'success',
          text: `Generated 24-hour password recovery link for ${target.email}.`,
        });
      }
    });
  };

  const openEditModal = (target: SafeAdminAccountDto) => {
    setEditingAdmin(target);
    setEditRole(target.adminRole);
    setEditPermissions(target.permissions);
  };

  const handleSavePermissions = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateAdminPermissionsAction({
        targetUserId: editingAdmin.id,
        adminRole: editRole,
        permissions: editPermissions,
      });
      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      if (res?.admin) {
        setAdmins((prev) => prev.map((a) => (a.id === editingAdmin.id ? res.admin! : a)));
        setEditingAdmin(null);
        setFeedback({
          type: 'success',
          text: `Updated role and module permissions for ${res.admin.name}.`,
        });
      }
    });
  };

  const handleCopyInvite = async () => {
    if (!issuedInvite) return;
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${issuedInvite.setupPath}`
        : issuedInvite.setupPath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 1800);
    } catch {}
  };

  const assignableModules = ADMIN_MODULES.filter((m) =>
    ASSIGNABLE_ADMIN_MODULE_IDS.includes(m.id)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E2E8E0] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8E0]/70 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#18261E]">
                Administrator Accounts & Access Control
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EEF7F0] text-[#1B4D2F] border border-[#78B98A]/40">
                Super Admin Only
              </span>
            </div>
            <p className="text-xs text-[#647067] mt-0.5">
              Provision staff administrators, scope module permissions, manage active status, and
              issue one-time password setup links.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'bg-[#EEF7F0] border-[#78B98A]/40 text-[#1B4D2F]'
            }`}
          >
            {feedback.type === 'error' ? (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {issuedInvite && (
          <div className="p-4 rounded-xl bg-[#FAFBF9] border border-[#78B98A]/50 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[#18261E]">
                {issuedInvite.kind === 'invite'
                  ? 'One-Time Invitation Password Setup Link'
                  : 'One-Time Password Recovery Link'}{' '}
                ({issuedInvite.email})
              </strong>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E7D4E] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#24663F]"
              >
                {copiedToken ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedToken ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] p-2.5 rounded-lg bg-white border border-[#E2E8E0] text-[#18261E] break-all">
              {issuedInvite.setupPath}
            </div>
            <p className="text-[11px] text-[#5B6B60]">
              Token: <code className="font-mono font-bold">{issuedInvite.token}</code> — Share
              through a secure internal channel. The recipient sets their own password at this link.
            </p>
          </div>
        )}

        {/* Create New Admin Form */}
        <form
          onSubmit={handleCreateAdmin}
          className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#18261E]">
            <UserPlus className="w-4 h-4 text-[#2E7D4E]" />
            <span>Create New Administrator Account</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-[#18261E] block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Meera Iyer"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white focus:outline-none focus:border-[#2E7D4E]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#18261E] block mb-1">Official Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="meera.admin@shikshasetu.org"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white focus:outline-none focus:border-[#2E7D4E]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#18261E] block mb-1">Admin Role</label>
              <select
                value={adminRole}
                onChange={(e) => setAdminRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white focus:outline-none focus:border-[#2E7D4E]"
              >
                {ASSIGNABLE_ADMIN_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#18261E] block">
              Module Permissions ({selectedPermissions.length} selected)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {assignableModules.map((mod) => {
                const checked = selectedPermissions.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EEF7F0] border-[#78B98A] text-[#1B4D2F] font-semibold'
                        : 'bg-white border-[#E2E8E0] text-[#4E5C53]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        togglePermission(selectedPermissions, setSelectedPermissions, mod.id)
                      }
                      className="accent-[#2E7D4E]"
                    />
                    <span className="truncate">{mod.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="bg-[#2E7D4E] hover:bg-[#24663F] text-white inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isPending ? 'Provisioning...' : 'Provision Admin & Issue Invite'}</span>
            </Button>
          </div>
        </form>

        {/* Admin Roster Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAFBF9] text-[#647067] border-b border-[#E2E8E0]">
              <tr>
                <th className="py-2.5 px-3">Administrator</th>
                <th className="py-2.5 px-3">Admin Role</th>
                <th className="py-2.5 px-3">Permissions</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Governance Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E0]/60">
              {admins.map((adm) => {
                const isRoot = isSuperAdminRole(adm.adminRole);
                const isSelf = adm.id === currentAdminId;
                return (
                  <tr key={adm.id} className="hover:bg-[#FAFBF9]/80 transition-colors">
                    <td className="py-3 px-3">
                      <strong className="text-[#18261E] block">{adm.name}</strong>
                      <span className="text-[#8E9990] text-[11px]">{adm.email}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          isRoot
                            ? 'bg-[#EEF7F0] text-[#1B4D2F] border-[#78B98A]/50'
                            : 'bg-[#FAFBF9] text-[#4E5C53] border-[#E2E8E0]'
                        }`}
                      >
                        {adm.adminRole}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      {isRoot ? (
                        <span className="text-[11px] font-semibold text-[#2E7D4E]">
                          All Platform Modules (Root)
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {adm.permissions.slice(0, 4).map((p) => (
                            <span
                              key={p}
                              className="px-1.5 py-0.5 rounded bg-[#FAFBF9] border border-[#E2E8E0] text-[10px] text-[#4E5C53]"
                            >
                              {p}
                            </span>
                          ))}
                          {adm.permissions.length > 4 && (
                            <span className="text-[10px] text-[#647067] font-semibold">
                              +{adm.permissions.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            adm.isActive
                              ? 'bg-[#EEF7F0] text-[#1B4D2F]'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {adm.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                        {adm.pendingPasswordSetup && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            Pending Password Setup
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                      {!isRoot && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={isPending}
                            onClick={() => openEditModal(adm)}
                            className="text-[11px] px-2 py-1"
                          >
                            Edit Access
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={isPending || !adm.isActive}
                            onClick={() => handleInitiateReset(adm)}
                            className="text-[11px] px-2 py-1 inline-flex items-center gap-1"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Reset</span>
                          </Button>
                          {!isSelf && (
                            <Button
                              size="sm"
                              variant={adm.isActive ? 'secondary' : 'primary'}
                              disabled={isPending}
                              onClick={() => handleToggleActive(adm)}
                              className="text-[11px] px-2 py-1 inline-flex items-center gap-1"
                            >
                              <Power className="w-3 h-3" />
                              <span>{adm.isActive ? 'Deactivate' : 'Activate'}</span>
                            </Button>
                          )}
                        </>
                      )}
                      {isRoot && (
                        <span className="text-[11px] text-[#8E9990] italic">Protected Root</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Activity Audit Log */}
      <div className="bg-white p-6 rounded-2xl border border-[#E2E8E0] shadow-xs space-y-3">
        <div className="border-b border-[#E2E8E0]/70 pb-3">
          <h4 className="text-sm font-bold text-[#18261E]">Recent Admin Authentication & Lifecycle Activity</h4>
          <p className="text-xs text-[#647067]">
            Audit records for admin logins, denied elevation attempts, permission updates, and
            status changes.
          </p>
        </div>

        <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
          {adminActivityLogs.length === 0 ? (
            <p className="text-[#8E9990] py-4 text-center">No admin lifecycle activity logged yet.</p>
          ) : (
            adminActivityLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 bg-[#FAFBF9] rounded-xl border border-[#E2E8E0] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <strong className="font-mono text-[#18261E]">{log.action}</strong>
                  <span className="block text-[11px] text-[#5B6B60] mt-0.5 break-all">
                    {log.detailsJson}
                  </span>
                </div>
                <span className="text-[10px] text-[#8E9990] shrink-0">
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Admin Permissions Modal */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8E0] p-6 max-w-lg w-full space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-[#E2E8E0] pb-3">
              <div>
                <h4 className="text-sm font-bold text-[#18261E]">
                  Edit Permissions: {editingAdmin.name}
                </h4>
                <span className="text-[11px] text-[#647067]">{editingAdmin.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="text-[#8E9990] hover:text-[#18261E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePermissions} className="space-y-4">
              <div>
                <label className="font-semibold text-[#18261E] block mb-1">Admin Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] focus:outline-none focus:border-[#2E7D4E]"
                >
                  {ASSIGNABLE_ADMIN_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-[#18261E] block mb-1.5">
                  Module Permissions ({editPermissions.length} selected)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-1">
                  {assignableModules.map((mod) => {
                    const checked = editPermissions.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer ${
                          checked
                            ? 'bg-[#EEF7F0] border-[#78B98A] text-[#1B4D2F] font-semibold'
                            : 'bg-[#FAFBF9] border-[#E2E8E0] text-[#4E5C53]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            togglePermission(editPermissions, setEditPermissions, mod.id)
                          }
                          className="accent-[#2E7D4E]"
                        />
                        <span className="truncate">{mod.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8E0]">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditingAdmin(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending}
                  className="bg-[#2E7D4E] text-white"
                >
                  {isPending ? 'Saving...' : 'Save Permissions'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
