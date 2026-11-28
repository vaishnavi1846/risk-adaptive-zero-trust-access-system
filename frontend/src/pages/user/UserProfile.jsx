import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { usersService } from '../../services'
import { Loading, formatDate } from '../../components/shared'
import { User, Mail, Calendar, Shield } from 'lucide-react'

export default function UserProfile() {
  const { user: authUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    usersService.getById(authUser.id)
      .then(r => setProfile(r.data))
      .finally(() => setLoading(false))
  }, [authUser.id])

  if (loading) return <Loading />

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Your account information</p>
        </div>
      </div>

      <div style={{ maxWidth: 500 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 800, color: 'white' }}>
              {profile?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{profile?.username}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-blue-light)', textTransform: 'uppercase' }}>{profile?.role}</div>
            </div>
          </div>

          {[
            { icon: User, label: 'Username', value: profile?.username },
            { icon: Mail, label: 'Email', value: profile?.email },
            { icon: Shield, label: 'Account Status', value: profile?.account_status },
            { icon: Calendar, label: 'Member Since', value: formatDate(profile?.created_at) },
            { icon: Calendar, label: 'Last Login', value: formatDate(profile?.last_login) },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border-primary)' }}>
              <Icon size={16} color="var(--text-muted)" />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', width: 120 }}>{label}</span>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500 }}>{value || '—'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
