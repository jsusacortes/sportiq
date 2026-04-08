import client from './client'
import type { Report } from '../types'

export const getReports = () => client.get<Report[]>('/reports')
