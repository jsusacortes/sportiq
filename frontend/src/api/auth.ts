import client from './client'
import type { User } from '../types'

export const register = (email: string, password: string, full_name: string) =>
  client.post<{ access_token: string; user: User }>('/auth/register', { email, password, full_name })

export const login = (email: string, password: string) =>
  client.post<{ access_token: string; user: User }>('/auth/login', { email, password })
