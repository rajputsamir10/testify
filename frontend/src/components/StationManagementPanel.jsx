"use client"

import React, { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Copy, Laptop, Plus, RefreshCw, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../api/adminAPI'
import { getErrorMessage } from '../utils/errors'

export default function StationManagementPanel({ allowEnroll = false }) {
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [showEnroll, setShowEnroll] = useState(false)
  const [enrollLabel, setEnrollLabel] = useState('')
  const [enrollPubKey, setEnrollPubKey] = useState('')
  const [enrolling, setEnrolling] = useState(false)

  const fetchStations = useCallback(async () => {
    try {
      setLoading(true)
      const { data } = await adminAPI.listStations()
      setStations(Array.isArray(data) ? data : [])
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load stations'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStations()
  }, [fetchStations])

  const handleApprove = async (id) => {
    setBusyId(id)
    try {
      await adminAPI.approveStation(id)
      toast.success('Station approved')
      await fetchStations()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to approve station'))
    } finally {
      setBusyId(null)
    }
  }

  const handleRevoke = async (id) => {
    setBusyId(id)
    try {
      await adminAPI.revokeStation(id)
      toast.info('Station revoked')
      await fetchStations()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to revoke station'))
    } finally {
      setBusyId(null)
    }
  }

  const handleEnroll = async (e) => {
    e.preventDefault()
    if (!enrollPubKey.trim()) {
      toast.error('Ed25519 public key (64 hex chars) is required')
      return
    }
    setEnrolling(true)
    try {
      await adminAPI.enrollStation({
        label: enrollLabel.trim() || 'Lab Station',
        public_key: enrollPubKey.trim(),
      })
      toast.success('Lab station enrolled and approved')
      setEnrollLabel('')
      setEnrollPubKey('')
      setShowEnroll(false)
      await fetchStations()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to enroll station'))
    } finally {
      setEnrolling(false)
    }
  }

  const pendingCount = stations.filter((s) => s.status === 'pending').length

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/50 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Laptop className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Authorized Testify OS Stations (Ed25519)
          </span>
          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {pendingCount} Pending
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {allowEnroll && (
            <button
              type="button"
              onClick={() => setShowEnroll((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-cyan-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Pre-Enroll Lab PC
            </button>
          )}
          <button
            type="button"
            onClick={fetchStations}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {allowEnroll && showEnroll && (
        <form onSubmit={handleEnroll} className="rounded-xl border border-indigo-200 bg-white p-4 space-y-3 dark:border-indigo-900/50 dark:bg-slate-800/80">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Pre-Enroll Fixed Lab PC / College USB
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Station label (e.g. Lab-1-PC-04)"
              value={enrollLabel}
              onChange={(e) => setEnrollLabel(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="text"
              placeholder="Ed25519 Public Key (64 hex chars)"
              value={enrollPubKey}
              onChange={(e) => setEnrollPubKey(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEnroll(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={enrolling}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {enrolling ? 'Enrolling...' : 'Enroll & Approve'}
            </button>
          </div>
        </form>
      )}

      {stations.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
          No stations registered yet. Ephemeral BYOD kiosks and pre-enrolled lab PCs will appear here.
        </p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {stations.map((station) => (
            <div
              key={station.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{station.label}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    {station.mode === 'enrolled' ? 'Lab PC' : 'BYOD Live ISO'}
                  </span>
                  {station.pairing_code && (
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-black tracking-widest text-indigo-700 dark:bg-indigo-950 dark:text-cyan-300">
                      Code: {station.pairing_code}
                    </span>
                  )}
                  {station.status === 'pending' && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <ShieldAlert className="h-3 w-3" /> Pending
                    </span>
                  )}
                  {station.status === 'approved' && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <ShieldCheck className="h-3 w-3" /> Approved
                    </span>
                  )}
                  {station.status === 'revoked' && (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                      <XCircle className="h-3 w-3" /> Revoked
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ID: <span className="font-mono">{station.id.slice(0, 8)}</span>
                  {station.approved_by_name ? ` • Approved by ${station.approved_by_name}` : ''}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {station.is_verified_build ? (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      Verified OS Build
                    </span>
                  ) : (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                      Unverified / Browser Mode
                    </span>
                  )}
                  {station.hardware_attestation?.squashfs_ro && (
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300">
                      RO SquashFS
                    </span>
                  )}
                  {station.hardware_attestation?.secure_boot && (
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300">
                      Secure Boot
                    </span>
                  )}
                  {station.hardware_attestation?.tpm_present && (
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300">
                      TPM 2.0
                    </span>
                  )}
                  {station.hardware_attestation?.lockdown && (
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300">
                      Lockdown: {station.hardware_attestation.lockdown}
                    </span>
                  )}
                  {station.os_digest && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(station.os_digest)
                        toast.success('OS Digest copied!')
                      }}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                      title={`Copy full os_digest: ${station.os_digest}`}
                    >
                      <Copy className="h-2.5 w-2.5" />
                      Digest: {station.os_digest.slice(0, 12)}…
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {station.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={busyId === station.id}
                    onClick={() => handleApprove(station.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {station.status !== 'revoked' && (
                  <button
                    type="button"
                    disabled={busyId === station.id}
                    onClick={() => handleRevoke(station.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
