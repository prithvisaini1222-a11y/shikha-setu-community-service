'use client';

import React, { useState, useTransition } from 'react';
import { provisionManagedInstitutionAction } from '@/actions/admin';
import { isFirebaseClientConfigured } from '@/lib/firebase/client';
import { uploadVerificationDocument } from '@/lib/firebase/storage';
import { Button } from '@/components/ui/atoms';
import { Building2, Check, Copy, Plus, ShieldCheck, Upload } from 'lucide-react';

interface ManagedInstitutionFormProps {
  onProvisioned: (institution: any) => void;
}

export function ManagedInstitutionForm({ onProvisioned }: ManagedInstitutionFormProps) {
  const [open, setOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [childCount, setChildCount] = useState('25');
  const [verificationDocUrl, setVerificationDocUrl] = useState('');
  const [autoVerify, setAutoVerify] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [setupInfo, setSetupInfo] = useState<{ email: string; setupPath: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingDoc(true);
    try {
      const { downloadUrl } = await uploadVerificationDocument(file, 'institutions');
      setVerificationDocUrl(downloadUrl);
      setFeedback({ type: 'success', text: `Uploaded ${file.name} securely to Firebase Storage.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to upload document.',
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSetupInfo(null);

    startTransition(async () => {
      const res = await provisionManagedInstitutionAction({
        orgName,
        email,
        registrationNumber,
        state,
        city,
        address,
        contactPerson,
        phone,
        childCount: Number(childCount) || 0,
        verificationDocUrl,
        autoVerify,
      });

      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }

      if (res?.institution) {
        onProvisioned(res.institution);
      }
      if (res?.setupPath) {
        setSetupInfo({ email, setupPath: res.setupPath });
      }
      setFeedback({
        type: 'success',
        text: `Managed Institution ${orgName} created. Share the one-time setup link below with the superintendent.`,
      });
      setOrgName('');
      setEmail('');
      setRegistrationNumber('');
      setAddress('');
      setContactPerson('');
      setPhone('');
      setVerificationDocUrl('');
    });
  };

  const copySetupLink = async () => {
    if (!setupInfo) return;
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${setupInfo.setupPath}`
        : setupInfo.setupPath;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs text-[#647067]">
          Institutions are onboarded exclusively through verified Admin governance (closed to public
          sign-up).
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setOpen((v) => !v)}
          className="bg-[#2E7D4E] hover:bg-[#24663F] text-white inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{open ? 'Hide Onboarding Form' : 'Onboard Institution'}</span>
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : 'bg-[#EEF7F0] border-[#78B98A]/40 text-[#1B4D2F]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {setupInfo && (
        <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#78B98A]/50 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-[#18261E] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#2E7D4E]" />
              Institution Password Setup Link ({setupInfo.email})
            </strong>
            <button
              type="button"
              onClick={copySetupLink}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E7D4E] text-white text-[11px] font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>
          <div className="font-mono text-[11px] p-2 rounded-lg bg-white border border-[#E2E8E0] break-all">
            {setupInfo.setupPath}
          </div>
        </div>
      )}

      {open && (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-3 text-xs"
        >
          <div className="flex items-center gap-2 font-bold text-[#18261E]">
            <Building2 className="w-4 h-4 text-[#2E7D4E]" />
            <span>Provision Managed CCI / NGO Account</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Organization / Home Name"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Official Institution Email"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="text"
              required
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="JJ Act / Darpan Reg. Number"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="text"
              required
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Superintendent / Contact Name"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contact Phone (+91...)"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="number"
              min={0}
              value={childCount}
              onChange={(e) => setChildCount(e.target.value)}
              placeholder="Children Count"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <input
              type="text"
              required
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="State"
              className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
            />
            <div className="flex flex-col gap-1.5">
              <input
                type="text"
                value={verificationDocUrl}
                onChange={(e) => setVerificationDocUrl(e.target.value)}
                placeholder="KYC Document URL (https://...)"
                className="px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
              />
              {isFirebaseClientConfigured() && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2E7D4E] cursor-pointer hover:underline">
                  <Upload className="w-3 h-3" />
                  <span>{uploadingDoc ? 'Uploading to Storage...' : 'Or upload PDF/Image to Firebase Storage'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    disabled={uploadingDoc}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Full Campus Address"
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8E0] bg-white"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-[#18261E] font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={autoVerify}
                onChange={(e) => setAutoVerify(e.target.checked)}
                className="accent-[#2E7D4E]"
              />
              <span>Mark KYC as Pre-Verified upon admin provisioning</span>
            </label>

            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="bg-[#2E7D4E] text-white"
            >
              {isPending ? 'Creating...' : 'Create Managed Institution'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
