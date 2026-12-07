'use client'

import { useEffect, useRef } from 'react'

/**
 * Track page views for live traffic analytics.
 * Sends to /api/traffic/track on mount + page change.
 */
export function useTrafficTracker(enabled: boolean = true) {
  const sessionIdRef = useRef<string>('')
  const startTimeRef = useRef<number>(Date.now())

  useEffect(() => {
    if (!enabled) return

    // Get or create session ID
    if (typeof window !== 'undefined') {
      let sid = sessionStorage.getItem('sgm_session_id')
      if (!sid) {
        sid = 'sess_' + Math.random().toString(36).slice(2, 16) + Date.now().toString(36)
        sessionStorage.setItem('sgm_session_id', sid)
      }
      sessionIdRef.current = sid
    }

    // Track page view
    const trackView = async () => {
      try {
        await fetch('/api/traffic/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            path: window.location.pathname + window.location.search,
            referrer: document.referrer || null,
          }),
        })
      } catch {}
    }
    trackView()

    // Track duration on unmount
    return () => {
      const duration = Math.floor((Date.now() - startTimeRef.current) / 1000)
      try {
        navigator.sendBeacon('/api/traffic/track', JSON.stringify({
          sessionId: sessionIdRef.current,
          path: window.location.pathname,
          duration,
          isBounce: duration < 10,
        }))
      } catch {}
    }
  }, [enabled])
}
