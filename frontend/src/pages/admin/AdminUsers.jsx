import { useState, useEffect } from 'react'
import { usersService } from '../../services'
import { Loading, formatDate } from '../../components/shared'
import { Users, Shield, X, Search, AlertTriangle } from 'lucide-react'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingUser, setEditingUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const res = await usersService.list()
      setUsers(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleUpdateRole = async (userId, newRole) => {
    try {
      await usersService.update(userId, { role: newRole })
      fetchUsers()
      setEditingUser(null)
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update user role')
    }
  }

  const handleToggleStatus = async (user) => {
    const nextStatus = user.account_status === 'active' ? 'suspended' : 'active'
    try {
      await usersService.update(user.id, { account_status: nextStatus })
      fetchUsers()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update user status')
    }
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === 'all' || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  if (loading) return <Loading message="Loading identity directory..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Users className="text-cyan-400" /> User & Identity Management
          </h1>
          <p className="text-slate-400 text-sm">
            Manage user accounts, roles, access privileges, and risk profile baselines
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search user or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 pl-9 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="card p-0 overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Failed Logins</th>
                <th className="px-6 py-4">Last Login</th>
                <th className="px-6 py-4">Created At</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                    No users match the search filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-200">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold text-xs">
                          {u.username.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-100">{u.username}</div>
                          <div className="text-xs text-slate-400">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      {editingUser === u.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            defaultValue={u.role}
                            onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                            className="bg-slate-900 border border-cyan-500 text-slate-100 text-xs rounded px-2 py-1"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button
                            onClick={() => setEditingUser(null)}
                            className="text-slate-400 hover:text-slate-200"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span
                          onClick={() => setEditingUser(u.id)}
                          className={`cursor-pointer px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 border ${
                            u.role === 'admin'
                              ? 'bg-purple-950/40 text-purple-400 border-purple-800/50'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          <Shield className="w-3 h-3" /> {u.role.toUpperCase()}
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          u.account_status === 'active'
                            ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40'
                            : u.account_status === 'suspended'
                            ? 'bg-amber-950/40 text-amber-400 border border-amber-800/40'
                            : 'bg-rose-950/40 text-rose-400 border border-rose-800/40'
                        }`}
                      >
                        {u.account_status?.toUpperCase()}
                      </span>
                    </td>

                    <td className="px-6 py-4 font-mono text-xs">
                      {(u.failed_login_attempts || 0) > 0 ? (
                        <span className="text-amber-400 font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> {u.failed_login_attempts}
                        </span>
                      ) : (
                        <span className="text-slate-500">0</span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-400">
                      {formatDate(u.last_login)}
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-400">
                      {formatDate(u.created_at)}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className={`text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
                          u.account_status === 'active'
                            ? 'bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-700/50'
                            : 'bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/50'
                        }`}
                      >
                        {u.account_status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
