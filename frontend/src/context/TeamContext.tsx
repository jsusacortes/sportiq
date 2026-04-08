import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import type { Team } from '../types'
import { getTeam } from '../api/teams'

interface TeamContextType {
  team: Team | null
  setTeam: (t: Team | null) => void
  refreshTeam: () => Promise<Team | null>
  reportsRefreshKey: number
  triggerReportsRefresh: () => void
}

const TeamContext = createContext<TeamContextType | null>(null)

export function TeamProvider({ children }: { children: ReactNode }) {
  const [team, setTeam] = useState<Team | null>(null)
  const [reportsRefreshKey, setReportsRefreshKey] = useState(0)

  const refreshTeam = useCallback(async () => {
    try {
      const res = await getTeam()
      setTeam(res.data)
      return res.data
    } catch {
      setTeam(null)
      return null
    }
  }, [])

  const triggerReportsRefresh = () => setReportsRefreshKey((k) => k + 1)

  return (
    <TeamContext.Provider value={{ team, setTeam, refreshTeam, reportsRefreshKey, triggerReportsRefresh }}>
      {children}
    </TeamContext.Provider>
  )
}

export const useTeam = () => {
  const ctx = useContext(TeamContext)
  if (!ctx) throw new Error('useTeam must be used within TeamProvider')
  return ctx
}
