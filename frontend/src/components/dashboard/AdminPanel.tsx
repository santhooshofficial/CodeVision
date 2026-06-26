import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSelector } from 'react-redux'
import { RootState } from '../../store'
import api from '../../utils/api'

interface Analytics {
  total_users: number
  total_projects: number
  total_executions: number
  recent_executions: any[]
}

export default function AdminPanel() {
  const navigate = useNavigate()
  const user = useSelector((s: RootState) => s.auth.user)
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'executions'>('overview')

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/')
      return
    }
    loadData()
  }, [user, navigate])

  const loadData = async () => {
    setLoading(true)
    try {
      const [analyticsRes, usersRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
      ])
      setAnalytics(analyticsRes.data)
      setUsers(usersRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const deleteUser = async (userId: number) => {
    if (!confirm('Delete this user?')) return
    await api.delete(`/admin/users/${userId}`)
    setUsers(users.filter(u => u.id !== userId))
  }

  const STATS = analytics ? [
    { label: 'Total Users',      value: analytics.total_users,      icon: '👥', color: 'text-blue-400' },
    { label: 'Total Projects',   value: analytics.total_projects,   icon: '📁', color: 'text-green-400' },
    { label: 'Total Executions', value: analytics.total_executions, icon: '▶',  color: 'text-purple-400' },
  ] : []

  return (
    <div className="min-h-screen">
      <header className="border-b border-white border-opacity-5 bg-surface-800 bg-opacity-50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/')} className="btn-ghost text-sm">← Back</button>
          <div className="w-px h-5 bg-white bg-opacity-10" />
          <span className="font-bold text-white">🛡 Admin Panel</span>
          <div className="ml-auto flex gap-2">
            {(['overview', 'users', 'executions'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                  activeTab === tab ? 'bg-primary-600 text-white' : 'bg-surface-700 text-gray-400 hover:bg-surface-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && analytics && (
              <div className="space-y-8">
                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {STATS.map((stat, i) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="glass-panel p-6 text-center"
                    >
                      <div className="text-3xl mb-2">{stat.icon}</div>
                      <div className={`text-4xl font-bold font-mono ${stat.color}`}>{stat.value}</div>
                      <div className="text-sm text-gray-400 mt-1">{stat.label}</div>
                    </motion.div>
                  ))}
                </div>

                {/* Recent executions table */}
                <div>
                  <h3 className="section-title">Recent Executions</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-surface-700 text-gray-400 text-xs uppercase">
                          <th className="text-left px-4 py-2">ID</th>
                          <th className="text-left px-4 py-2">Project</th>
                          <th className="text-left px-4 py-2">Time (s)</th>
                          <th className="text-left px-4 py-2">Status</th>
                          <th className="text-left px-4 py-2">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.recent_executions.map((exec) => (
                          <tr key={exec.id} className="border-t border-white border-opacity-5 hover:bg-surface-700 transition-colors">
                            <td className="px-4 py-2.5 font-mono text-gray-400">#{exec.id}</td>
                            <td className="px-4 py-2.5 text-white">{exec.project_id}</td>
                            <td className="px-4 py-2.5 font-mono text-accent-yellow">{exec.execution_time?.toFixed(3)}</td>
                            <td className="px-4 py-2.5">
                              <span className={`tag ${exec.error ? 'bg-red-500 bg-opacity-20 text-red-400' : 'bg-green-500 bg-opacity-20 text-green-400'}`}>
                                {exec.error ? 'Error' : 'Success'}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-gray-500 text-xs">{new Date(exec.created_at).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div>
                <h3 className="section-title">All Users ({users.length})</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-surface-700 text-gray-400 text-xs uppercase">
                        <th className="text-left px-4 py-2">ID</th>
                        <th className="text-left px-4 py-2">Username</th>
                        <th className="text-left px-4 py-2">Email</th>
                        <th className="text-left px-4 py-2">Role</th>
                        <th className="text-left px-4 py-2">Joined</th>
                        <th className="text-left px-4 py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id} className="border-t border-white border-opacity-5 hover:bg-surface-700 transition-colors">
                          <td className="px-4 py-3 font-mono text-gray-400">#{u.id}</td>
                          <td className="px-4 py-3 text-white font-medium">{u.username}</td>
                          <td className="px-4 py-3 text-gray-300">{u.email}</td>
                          <td className="px-4 py-3">
                            <span className={`tag ${u.role === 'admin' ? 'bg-purple-500 bg-opacity-20 text-purple-400' : 'bg-surface-600 text-gray-400'}`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                          <td className="px-4 py-3">
                            {u.role !== 'admin' && (
                              <button
                                onClick={() => deleteUser(u.id)}
                                className="text-xs text-red-400 hover:text-red-300 transition-colors"
                              >
                                Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
