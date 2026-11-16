import { useState } from 'react'
import type { FormEvent } from 'react'
import { Info } from 'lucide-react'

export interface RegistrationInput {
  name: string
  phone: string
  email: string
  marketingConsent: boolean
}

interface RegistrationFormProps {
  cafeName: string
  onSubmit: (data: RegistrationInput) => void
}

interface FormErrors {
  name?: string
  phone?: string
  email?: string
  privacy?: string
}

export default function RegistrationForm({ cafeName, onSubmit }: RegistrationFormProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [privacy, setPrivacy] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})

  function validate(): FormErrors {
    const next: FormErrors = {}
    const trimmedName = name.trim()
    if (trimmedName.length < 2) next.name = 'Please enter your name (at least 2 letters).'
    if (trimmedName.length > 60) next.name = 'Name is too long.'

    if (phone.trim() !== '') {
      const digits = phone.replace(/[\s-]/g, '').replace(/^\+91/, '').replace(/^0/, '')
      if (!/^[6-9]\d{9}$/.test(digits)) {
        next.phone = 'Enter a valid 10-digit Indian mobile number, or leave it empty.'
      }
    }

    if (email.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address, or leave it empty.'
    }

    if (!privacy) next.privacy = 'Please accept the privacy notice to continue.'
    return next
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return
    onSubmit({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      marketingConsent: marketing,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="name" className="label">
          Your name
        </label>
        <input
          id="name"
          className="field"
          type="text"
          autoComplete="name"
          placeholder="e.g. Aarav Sharma"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {errors.name && <p className="mt-1 text-sm text-red-700">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor="phone" className="label">
          Mobile number <span className="font-normal text-charcoal/50">(optional)</span>
        </label>
        <input
          id="phone"
          className="field"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        {errors.phone && <p className="mt-1 text-sm text-red-700">{errors.phone}</p>}
      </div>

      <div>
        <label htmlFor="email" className="label">
          Email <span className="font-normal text-charcoal/50">(optional)</span>
        </label>
        <input
          id="email"
          className="field"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errors.email && <p className="mt-1 text-sm text-red-700">{errors.email}</p>}
      </div>

      <div className="space-y-3 rounded-2xl bg-beige/60 p-4">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-coffee-600"
            checked={privacy}
            onChange={(e) => setPrivacy(e.target.checked)}
          />
          <span>
            I agree that {cafeName} may store my details to run my membership. I can ask for my
            data to be deleted at any time.
          </span>
        </label>
        {errors.privacy && <p className="text-sm text-red-700">{errors.privacy}</p>}

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-coffee-600"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
          />
          <span>
            <span className="text-charcoal/50">(Optional)</span> I would also like to receive
            offers and updates from {cafeName}.
          </span>
        </label>
      </div>

      <button type="submit" className="btn-primary w-full">
        Preview my membership card
      </button>

      <p className="flex items-start gap-2 text-xs text-charcoal/60">
        <Info size={14} className="mt-0.5 shrink-0" />
        Preview mode: nothing is saved yet. Real registration will be switched on in Phase 2.
      </p>
    </form>
  )
}
