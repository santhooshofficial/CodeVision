import React, { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { removeNotification } from '../../store/uiSlice'

export default function NotificationToast() {
  const dispatch = useDispatch<AppDispatch>()
  const notifications = useSelector((s: RootState) => s.ui.notifications)

  useEffect(() => {
    notifications.forEach((n) => {
      const timer = setTimeout(() => dispatch(removeNotification(n.id)), 4000)
      return () => clearTimeout(timer)
    })
  }, [notifications, dispatch])

  const icons = { success: '✓', error: '✕', info: 'ℹ' }
  const colors = {
    success: 'bg-green-500 bg-opacity-20 border-green-500 text-green-300',
    error:   'bg-red-500 bg-opacity-20 border-red-500 text-red-300',
    info:    'bg-blue-500 bg-opacity-20 border-blue-500 text-blue-300',
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {notifications.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, x: 40, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.9 }}
            className={`
              pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border
              backdrop-blur-md shadow-lg max-w-sm text-sm font-medium
              ${colors[n.type]}
            `}
          >
            <span className="text-base">{icons[n.type]}</span>
            <span>{n.message}</span>
            <button
              onClick={() => dispatch(removeNotification(n.id))}
              className="ml-auto opacity-60 hover:opacity-100 transition-opacity"
            >✕</button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
