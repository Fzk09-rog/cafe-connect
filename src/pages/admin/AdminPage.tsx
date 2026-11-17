import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ExternalLink, Loader2, LogOut, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import {
  createCafe,
  fetchAdminCafes,
  fetchAdminOwners,
  linkCafeOwner,
  unlinkCafeOwner,
  updateCafeFlags,
} from '../../lib/dashboardApi'
import type { AdminCafe, AdminOwner } from '../../lib/dashboardApi'
import Spinner from '../../components/Spinner'
import { Link } from 'react-router-dom'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

function OwnersPanel({ cafe, onChanged }: { cafe: AdminCafe; onChanged: () => void }) {
  const [owners, setOwners] = useState<AdminOwner[] | null>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setOwners(await fetchAdminOwners(cafe.cafe_id))
    } catch {
      setProblem("Couldn't load owners.")
    }
  }, [cafe.cafe_id])

  useEffect(() => {
    load()
  }, [load])

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (busy || email.trim() === '') return
    setBusy(true)
    setMessage(null)
    setProblem(null)
    try {
      const result = await linkCafeOwner(cafe.cafe_id, email.trim())
      if (result === 'linked') {
        setMessage('Owner added.')
        setEmail('')
        await load()
        onChanged()
      } else if (result === 'already_linked') {
        setProblem('That person is already an owner of this café.')
      } else if (result === 'user_not_found') {
        setProblem(
          'No login exists for that email yet. Create the user in Supabase first (see the instructions above), then try again.',
        )
      } else {
        setProblem('Something went wrong. Please try again.')
      }
    } catch {
      setProblem('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(owner: AdminOwner) {
    if (!window.confirm(`Remove ${owner.email} from ${cafe.name}? They will lose access to its dashboard.`)) return
    try {
      const ok = await unlinkCafeOwner(owner.admin_id)
      if (ok) {
        await load()
        onChanged()
      } else {
        setProblem("Couldn't remove that owner.")
      }
    } catch {
      setProblem("Couldn't remove that owner.")
    }
  }

  return (
    <div className="mt-4 rounded-2xl bg-beige/50 p-4">
      <p className="text-sm font-medium text-coffee-900">Owners of {cafe.name}</p>
      {owners === null ? (
        <p className="mt-2 text-sm">Loading…</p>
      ) : owners.length === 0 ? (
        <p className="mt-2 text-sm text-charcoal/65">No owners yet.</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {owners.map((o) => (
            <li key={o.admin_id} className="flex items-center justify-between gap-3 text-sm">
              <span>{o.email}</span>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-red-700 underline"
                onClick={() => handleRemove(o)}
              >
                <Trash2 size={14} /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleAdd} className="mt-3 flex flex-wrap gap-2">
        <label htmlFor={`owner-email-${cafe.cafe_id}`} className="sr-only">
          Owner email
        </label>
        <input
          id={`owner-email-${cafe.cafe_id}`}
          type="email"
          className="field !w-auto min-w-0 flex-1"
          placeholder="owner@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Add owner
        </button>
      </form>
      {message && <p role="status" className="mt-2 text-sm text-coffee-700">{message}</p>}
      {problem && <p role="alert" className="mt-2 text-sm text-red-800">{problem}</p>}
    </div>
  )
}

export default function AdminPage() {
  const { session, ownerCafes, signOut } = useAuth()
  const [cafes, setCafes] = useState<AdminCafe[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [openOwners, setOpenOwners] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [stamps, setStamps] = useState('8')
  const [programme, setProgramme] = useState('Loyalty Stamps')
  const [reward, setReward] = useState('')
  const [creating, setCreating] = useState(false)
  const [createProblem, setCreateProblem] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setCafes(await fetchAdminCafes())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const totals = useMemo(() => {
    const list = cafes ?? []
    return {
      cafes: list.filter((c) => c.is_active).length,
      members: list.reduce((sum, c) => sum + Number(c.members), 0),
      new30: list.reduce((sum, c) => sum + Number(c.new_30d), 0),
    }
  }, [cafes])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (creating) return
    setCreateProblem(null)
    setNotice(null)
    const cleanName = name.trim()
    const cleanSlug = slug.trim().toLowerCase()
    const stampCount = Number(stamps)
    if (cleanName.length < 2 || cleanName.length > 80) {
      setCreateProblem('The café name must be 2 to 80 characters.')
      return
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cleanSlug) || cleanSlug.length < 3 || cleanSlug.length > 40) {
      setCreateProblem('The web address must be 3 to 40 letters or numbers, with single dashes between words.')
      return
    }
    if (!Number.isInteger(stampCount) || stampCount < 3 || stampCount > 20) {
      setCreateProblem('Stamps for a reward must be a whole number from 3 to 20.')
      return
    }
    setCreating(true)
    try {
      const problem = await createCafe({
        slug: cleanSlug,
        name: cleanName,
        stamps_required: stampCount,
        loyalty_title: programme.trim() || 'Loyalty Stamps',
        loyalty_reward: reward.trim(),
      })
      if (problem) {
        setCreateProblem(problem)
      } else {
        setNotice(`Café created. Its page is /cafe/${cleanSlug}. Now add an owner below.`)
        setName('')
        setSlug('')
        setSlugTouched(false)
        setReward('')
        await reload()
      }
    } catch {
      setCreateProblem('Something went wrong. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  async function changeFlags(cafe: AdminCafe, changes: { is_active?: boolean; setup_status?: string }) {
    setNotice(null)
    try {
      const ok = await updateCafeFlags(cafe.cafe_id, changes)
      if (!ok) setNotice("That change wasn't saved. You may not have permission.")
      await reload()
    } catch {
      setNotice('Something went wrong. Please try again.')
    }
  }

  function toggleActive(cafe: AdminCafe) {
    if (cafe.is_active) {
      const sure = window.confirm(
        `Deactivate ${cafe.name}? Its public page will stop working and new customers can't join. Existing data is kept.`,
      )
      if (!sure) return
    }
    changeFlags(cafe, { is_active: !cafe.is_active })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-coffee-500">Platform administration</p>
          <h1 className="text-2xl font-bold sm:text-3xl">All cafés</h1>
          <p className="text-sm text-charcoal/60">Signed in as {session?.user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ownerCafes.length > 0 && (
            <Link to="/owner" className="btn-secondary !px-4 !py-2">
              Café dashboard
            </Link>
          )}
          <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => signOut()}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="mb-4 rounded-2xl bg-beige px-4 py-3 text-sm text-coffee-700">
          {notice}
        </p>
      )}

      {failed && <p className="surface mb-4 text-sm text-red-800">We couldn't load the cafés. Please refresh.</p>}
      {!cafes && !failed && <Spinner />}

      {cafes && (
        <>
          <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
            {[
              ['Active cafés', totals.cafes],
              ['Total members', totals.members],
              ['New in 30 days', totals.new30],
            ].map(([label, value]) => (
              <div key={String(label)} className="surface !p-4">
                <p className="font-display text-3xl font-bold text-coffee-900">{value}</p>
                <p className="mt-0.5 text-sm text-charcoal/65">{label}</p>
              </div>
            ))}
          </div>

          <ul className="space-y-4">
            {cafes.map((cafe) => (
              <li key={cafe.cafe_id} className="surface">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-xl font-semibold text-coffee-900">
                      {cafe.name}{' '}
                      {cafe.is_demo && (
                        <span className="ml-1 rounded-full bg-sand/70 px-2 py-0.5 align-middle font-sans text-xs font-medium text-coffee-700">
                          Demo
                        </span>
                      )}
                      {!cafe.is_active && (
                        <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 align-middle font-sans text-xs font-medium text-red-800">
                          Inactive
                        </span>
                      )}
                    </p>
                    <a
                      href={`/cafe/${cafe.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-coffee-600 underline"
                    >
                      /cafe/{cafe.slug} <ExternalLink size={13} />
                    </a>
                  </div>
                  <p className="text-sm text-charcoal/70">
                    {cafe.members} members · {cafe.new_30d} new (30 days) · {cafe.owners} owner
                    {Number(cafe.owners) === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <label htmlFor={`status-${cafe.cafe_id}`} className="sr-only">
                    Setup status
                  </label>
                  <select
                    id={`status-${cafe.cafe_id}`}
                    className="field !w-auto"
                    value={cafe.setup_status}
                    onChange={(e) => changeFlags(cafe, { setup_status: e.target.value })}
                  >
                    <option value="trial">Trial</option>
                    <option value="active">Active (paying)</option>
                    <option value="paused">Paused</option>
                    <option value="ended">Ended</option>
                  </select>
                  <button type="button" className="btn-secondary" onClick={() => toggleActive(cafe)}>
                    {cafe.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setOpenOwners(openOwners === cafe.cafe_id ? null : cafe.cafe_id)}
                  >
                    Owners
                  </button>
                </div>

                {openOwners === cafe.cafe_id && <OwnersPanel cafe={cafe} onChanged={reload} />}
              </li>
            ))}
          </ul>
        </>
      )}

      <section className="surface mt-8">
        <h2 className="text-xl font-semibold">Add a café</h2>
        <form onSubmit={handleCreate} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="c-name" className="label">Café name</label>
            <input
              id="c-name"
              className="field"
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!slugTouched) setSlug(slugify(e.target.value))
              }}
            />
          </div>
          <div>
            <label htmlFor="c-slug" className="label">Web address (/cafe/…)</label>
            <input
              id="c-slug"
              className="field font-mono"
              maxLength={40}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value.toLowerCase())
              }}
            />
          </div>
          <div>
            <label htmlFor="c-stamps" className="label">Stamps for a reward (3 to 20)</label>
            <input id="c-stamps" className="field" inputMode="numeric" value={stamps} onChange={(e) => setStamps(e.target.value)} />
          </div>
          <div>
            <label htmlFor="c-programme" className="label">Programme name</label>
            <input id="c-programme" className="field" maxLength={60} value={programme} onChange={(e) => setProgramme(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="c-reward" className="label">Reward (optional)</label>
            <input id="c-reward" className="field" maxLength={150} placeholder="Your 9th drink is on us" value={reward} onChange={(e) => setReward(e.target.value)} />
          </div>
          {createProblem && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:col-span-2">
              {createProblem}
            </p>
          )}
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={creating}>
              {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Create café
            </button>
          </div>
        </form>
      </section>

      <section className="surface mt-6 bg-beige/50">
        <h2 className="text-lg font-semibold">How to give a café owner a login</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-charcoal/80">
          <li>
            In Supabase, open <strong>Authentication → Users → Add user → Create new user</strong>.
          </li>
          <li>
            Enter the owner's email and a strong password, and tick <strong>Auto Confirm User</strong>.
          </li>
          <li>
            Come back here, open the café's <strong>Owners</strong> panel, type the same email and
            click <strong>Add owner</strong>.
          </li>
          <li>Give the owner their email and password. They can change the password in Settings.</li>
        </ol>
        <p className="mt-2 text-xs text-charcoal/55">
          Creating the login itself must happen in Supabase, because it needs a secret key that must
          never be placed in the website.
        </p>
      </section>
    </div>
  )
}
