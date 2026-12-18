import { dashboardRepository, type DashboardRepositoryContract, type DashboardSnapshot } from '@backend/repositories/dashboardRepository'

export type DashboardData = DashboardSnapshot

export class DashboardService {
  constructor(private readonly repository: DashboardRepositoryContract) {}
  load(startDate: string, endDate: string): Promise<DashboardData> { return this.repository.load(startDate, endDate) }
}

export const dashboardService = new DashboardService(dashboardRepository)
