import client from './client'
import type { Team } from '../types'

export interface TeamBody {
  name: string
  sport: string
  level: string
  country: string
  num_athletes: number
  phone?: string
}

export const getTeam = () => client.get<Team>('/teams/me')
export const createTeam = (body: TeamBody) => client.post<Team>('/teams/me', body)
export const updateTeam = (body: TeamBody) => client.put<Team>('/teams/me', body)
