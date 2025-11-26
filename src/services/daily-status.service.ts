import { supabase } from '@/lib/supabase'

export interface DailyStatus {
  id: string
  student_id: string
  status: 'bad' | 'neutral' | 'good'
  created_at: string
  updated_at: string
}

class DailyStatusService {
  async getStatusForDateRange(
    studentId: string,
    startDate: string,
    endDate: string,
  ): Promise<DailyStatus[]> {
    const { data, error } = await supabase
      .from('daily_status')
      .select('*')
      .eq('student_id', studentId)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching daily status:', error)
      throw error
    }

    return (data || []) as DailyStatus[]
  }

  async getStatusForStudent(studentId: string, limit: number = 30): Promise<DailyStatus[]> {
    const { data, error } = await supabase
      .from('daily_status')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('Error fetching daily status:', error)
      throw error
    }

    return (data || []) as DailyStatus[]
  }

  async getTodayStatus(studentId: string): Promise<DailyStatus | null> {
    const today = new Date().toISOString().split('T')[0] as string

    const { data, error } = await supabase
      .from('daily_status')
      .select('*')
      .eq('student_id', studentId)
      .gte('created_at', today)
      .lt('created_at', new Date(new Date(today).getTime() + 86400000).toISOString().split('T')[0])
      .maybeSingle()

    if (error) {
      console.error('Error fetching today status:', error)
      throw error
    }

    return data as DailyStatus | null
  }

  async getStatusStats(
    studentId: string,
    startDate: string,
    endDate: string,
  ): Promise<{ good: number; neutral: number; bad: number }> {
    const statuses = await this.getStatusForDateRange(studentId, startDate, endDate)

    return statuses.reduce(
      (acc, status) => {
        if (status.status === 'good') acc.good++
        else if (status.status === 'neutral') acc.neutral++
        else if (status.status === 'bad') acc.bad++
        return acc
      },
      { good: 0, neutral: 0, bad: 0 },
    )
  }
}

export const dailyStatusService = new DailyStatusService()
