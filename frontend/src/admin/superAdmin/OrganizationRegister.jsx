
import {
    ArrowLeft,
    BriefcaseBusiness,
    Building2,
    CheckCircle2,
    GraduationCap,
    Mail,
    MapPin,
    Phone,
    Send,
    ShieldCheck
} from 'lucide-react'
import { useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const OrganizationRegister = () => {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [formData, setFormData] = useState({
    organizationName: '',
    organizationType: 'College',
    officialEmail: '',
    contactPerson: '',
    phone: '',
    location: ''
  })
  const [errors, setErrors] = useState({})

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: '' }))
    setServerError('')
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.organizationName.trim()) newErrors.organizationName = 'Organization name is required'
    if (!formData.officialEmail.trim()) newErrors.officialEmail = 'Official email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.officialEmail)) newErrors.officialEmail = 'Enter a valid email'
    if (!formData.contactPerson.trim()) newErrors.contactPerson = 'Contact person is required'
    if (!/^[0-9]{10}$/.test(formData.phone)) newErrors.phone = 'Enter a valid 10-digit phone number'
    if (!formData.location.trim()) newErrors.location = 'Location is required'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) return

    setLoading(true)
    setServerError('')

    try {
      const response = await fetch(`${API_URL}/organizations/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          organizationName: formData.organizationName.trim(),
          officialEmail: formData.officialEmail.trim(),
          contactPerson: formData.contactPerson.trim(),
          location: formData.location.trim()
        })
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.error ||
          (response.status === 409
            ? 'This organization email is already registered.'
            : 'Unable to submit registration. Please try again.')
        )
      }

      setSubmitted(true)
    } catch (error) {
      setServerError(error.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10'
  const labelClass = 'mb-2 block text-sm font-semibold text-slate-700'

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50 sm:p-12">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Registration Submitted Successfully</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Your organization registration has been saved successfully. Your application is now waiting for Super Admin review.
          </p>
          <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
            <div className="flex items-center gap-2 font-semibold text-amber-800">
              <ShieldCheck className="h-5 w-5" />
              Pending Super Admin Approval
            </div>
            <p className="mt-2 text-sm leading-6 text-amber-700">
              Organization access will be granted only after the Super Admin reviews and approves the application.
            </p>
          </div>
          <button
            onClick={() => {
              setSubmitted(false)
              setFormData({
                organizationName: '',
                organizationType: 'College',
                officialEmail: '',
                contactPerson: '',
                phone: '',
                location: ''
              })
            }}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Register Another Organization
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">ConnectMeet</h1>
            <p className="text-xs font-medium text-slate-500">Organization Registration</p>
          </div>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="relative overflow-hidden bg-slate-950 p-8 text-white sm:p-10">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

            <div className="relative">
              <div className="mb-10 inline-flex rounded-2xl bg-white/10 p-3">
                <Building2 className="h-7 w-7 text-blue-300" />
              </div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
                Join ConnectMeet
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                Bring your organization together.
              </h2>
              <p className="mt-5 text-sm leading-7 text-slate-300">
                Create a dedicated collaboration space for your college, university, or company.
              </p>

              <div className="mt-10 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-white/10 p-2">
                    <ShieldCheck className="h-5 w-5 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Verified organizations</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">Every application is reviewed by our Super Admin.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-white/10 p-2">
                    <GraduationCap className="h-5 w-5 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">One collaborative workspace</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">Connect students, faculty, teams, and employees.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-white/10 p-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Approval-based access</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">Organization access starts after approval.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10">
            <div className="mb-8">
              <p className="text-sm font-semibold text-blue-600">GET STARTED</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">Register your organization</h2>
              <p className="mt-2 text-sm text-slate-500">Fill in the details to submit your registration application.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className={labelClass}>Organization Name</label>
                <input
                  name="organizationName"
                  value={formData.organizationName}
                  onChange={handleChange}
                  placeholder="Enter college or company name"
                  className={inputClass}
                />
                {errors.organizationName && <p className="mt-1 text-xs text-red-500">{errors.organizationName}</p>}
              </div>

              <div>
                <label className={labelClass}>Organization Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {['College', 'Company'].map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, organizationType: type }))}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        formData.organizationType === type
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {type === 'College' ? <GraduationCap className="h-4 w-4" /> : <BriefcaseBusiness className="h-4 w-4" />}
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass}>Official Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    name="officialEmail"
                    value={formData.officialEmail}
                    onChange={handleChange}
                    placeholder="admin@organization.com"
                    className={`${inputClass} pl-11`}
                  />
                </div>
                {errors.officialEmail && <p className="mt-1 text-xs text-red-500">{errors.officialEmail}</p>}
              </div>

              <div>
                <label className={labelClass}>Contact Person</label>
                <input
                  name="contactPerson"
                  value={formData.contactPerson}
                  onChange={handleChange}
                  placeholder="Enter authorized person's name"
                  className={inputClass}
                />
                {errors.contactPerson && <p className="mt-1 text-xs text-red-500">{errors.contactPerson}</p>}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="10-digit number"
                      maxLength={10}
                      className={`${inputClass} pl-11`}
                    />
                  </div>
                  {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
                </div>

                <div>
                  <label className={labelClass}>City / Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      placeholder="City"
                      className={`${inputClass} pl-11`}
                    />
                  </div>
                  {errors.location && <p className="mt-1 text-xs text-red-500">{errors.location}</p>}
                </div>
              </div>

              {serverError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Submitting...' : 'Submit Registration'}
                <Send className="h-4 w-4" />
              </button>

              <p className="text-center text-xs leading-5 text-slate-400">
                Submitting an application does not grant immediate access. Super Admin approval is required.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrganizationRegister
