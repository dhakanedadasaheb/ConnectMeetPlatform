
import {
  Mic,
  Monitor,
  RefreshCw,
  Save,
  Settings,
  Video,
  Volume2,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'

const DEFAULT_SETTINGS = {
  microphone: '',
  camera: '',
  speaker: '',
  videoQuality: '720p',
  backgroundBlur: false,
  noiseCancellation: false
}

const MeetingSettings = ({ onClose, onSave }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [devices, setDevices] = useState({
    microphones: [],
    cameras: [],
    speakers: []
  })
  const [loading, setLoading] = useState(false)

  const getDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      toast.error('Device detection is not supported in this browser')
      return
    }

    try {
      setLoading(true)

      const allDevices = await navigator.mediaDevices.enumerateDevices()

      setDevices({
        microphones: allDevices.filter(device => device.kind === 'audioinput'),
        cameras: allDevices.filter(device => device.kind === 'videoinput'),
        speakers: allDevices.filter(device => device.kind === 'audiooutput')
      })

      setSettings(prev => ({
        ...prev,
        microphone: allDevices.some(d => d.kind === 'audioinput' && d.deviceId === prev.microphone)
          ? prev.microphone
          : allDevices.find(d => d.kind === 'audioinput')?.deviceId || '',
        camera: allDevices.some(d => d.kind === 'videoinput' && d.deviceId === prev.camera)
          ? prev.camera
          : allDevices.find(d => d.kind === 'videoinput')?.deviceId || '',
        speaker: allDevices.some(d => d.kind === 'audiooutput' && d.deviceId === prev.speaker)
          ? prev.speaker
          : allDevices.find(d => d.kind === 'audiooutput')?.deviceId || ''
      }))
    } catch (error) {
      console.error('Device detection error:', error)
      toast.error('Unable to detect devices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem('connectmeet-settings')

      if (saved) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...JSON.parse(saved)
        })
      }
    } catch (error) {
      console.error('Settings loading error:', error)
    }

    getDevices()

    navigator.mediaDevices?.addEventListener?.('devicechange', getDevices)

    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', getDevices)
    }
  }, [])

  const updateSetting = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleSave = () => {
    try {
      localStorage.setItem('connectmeet-settings', JSON.stringify(settings))
      onSave?.(settings)
      toast.success('Settings saved successfully!')
      onClose?.()
    } catch (error) {
      console.error('Settings save error:', error)
      toast.error('Unable to save settings')
    }
  }

  const SelectField = ({ label, icon: Icon, value, options, onChange }) => (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <Icon size={17} />
        </span>
        {label}
      </label>

      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition-all duration-200 hover:border-blue-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
      >
        {options.length === 0 ? (
          <option value="">No devices found</option>
        ) : (
          options.map((option, index) => (
            <option key={option.deviceId || index} value={option.deviceId}>
              {option.label || `${label} ${index + 1}`}
            </option>
          ))
        )}
      </select>
    </div>
  )

  const ToggleSetting = ({ title, description, checked, onChange }) => (
    <div className="group flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-white px-4 py-4 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/30 hover:shadow-sm">
      <div className="min-w-0">
        <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>

      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-4 focus:ring-blue-500/15 ${
          checked ? 'bg-blue-600' : 'bg-slate-300'
        }`}
        aria-label={`Toggle ${title}`}
        aria-pressed={checked}
      >
        <span
          className={`absolute top-1 size-4 rounded-full bg-white shadow-sm transition-all duration-200 ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  )

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/50 bg-white shadow-[0_25px_80px_-15px_rgba(15,23,42,0.45)] sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <Settings size={21} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Meeting Settings
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Customize your meeting experience
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-red-500"
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-7 overflow-y-auto bg-slate-50/70 p-5 sm:p-7">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Audio & Video Devices
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Select your preferred meeting devices
                </p>
              </div>

              <button
                onClick={getDevices}
                disabled={loading}
                className="flex shrink-0 items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 transition-all duration-200 hover:border-blue-300 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>

            <div className="space-y-5">
              <SelectField
                label="Microphone"
                icon={Mic}
                value={settings.microphone}
                options={devices.microphones}
                onChange={value => updateSetting('microphone', value)}
              />

              <SelectField
                label="Camera"
                icon={Video}
                value={settings.camera}
                options={devices.cameras}
                onChange={value => updateSetting('camera', value)}
              />

              <SelectField
                label="Speaker"
                icon={Volume2}
                value={settings.speaker}
                options={devices.speakers}
                onChange={value => updateSetting('speaker', value)}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-5">
              <h3 className="text-sm font-bold text-slate-900">Video Quality</h3>
              <p className="mt-1 text-xs text-slate-500">
                Choose your preferred video resolution
              </p>
            </div>

            <SelectField
              label="Resolution"
              icon={Monitor}
              value={settings.videoQuality}
              options={[
                { deviceId: '360p', label: '360p - Low' },
                { deviceId: '720p', label: '720p - HD' },
                { deviceId: '1080p', label: '1080p - Full HD' }
              ]}
              onChange={value => updateSetting('videoQuality', value)}
            />
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Additional Settings
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Personalize your audio and video experience
              </p>
            </div>

            <div className="space-y-3">
              <ToggleSetting
                title="Background Blur"
                description="Blur your background during meetings"
                checked={settings.backgroundBlur}
                onChange={value => updateSetting('backgroundBlur', value)}
              />

              <ToggleSetting
                title="Noise Cancellation"
                description="Reduce unwanted background noise"
                checked={settings.noiseCancellation}
                onChange={value => updateSetting('noiseCancellation', value)}
              />
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-7">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-blue-600/30"
          >
            <Save size={16} />
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}

export default MeetingSettings
