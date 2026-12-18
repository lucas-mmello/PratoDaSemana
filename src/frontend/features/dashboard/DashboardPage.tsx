import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, CalendarPlus, Check, ChefHat, ChevronLeft, ChevronRight, CircleHelp, Clock3, CookingPot, ListChecks, ShoppingBasket, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { MealPlan } from '@backend/models'
import { dashboardService, type DashboardData } from '@backend/services/dashboard/dashboardService'
import { DashboardLoadingSkeleton } from '../shared/components/LoadingSkeletons'

type Period = 'week' | '7days' | 'month' | '30days' | '3months' | 'custom'
const periodLabels: Record<Period, string> = { week: 'Esta semana', '7days': 'Últimos 7 dias', month: 'Este mês', '30days': 'Últimos 30 dias', '3months': 'Últimos 3 meses', custom: 'Personalizado' }
const todayISO = () => toISO(new Date())
function toISO(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
function shiftDays(date: Date, amount: number) { const result = new Date(date); result.setDate(result.getDate() + amount); return result }
function formatShort(date: string) { return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(`${date}T12:00:00`)).replace('.', '') }
function weekStart(date: Date) { const result = new Date(date); result.setHours(0, 0, 0, 0); result.setDate(result.getDate() - ((result.getDay() + 6) % 7)); return result }
function getRange(period: Period, reference = new Date(), customStart = todayISO(), customEnd = todayISO(), offset = 0) {
  const base = new Date(reference)
  let start: Date; let end: Date
  if (period === 'week') { base.setDate(base.getDate() + offset * 7); start = weekStart(base); end = shiftDays(start, 6) }
  else if (period === 'month') { start = new Date(base.getFullYear(), base.getMonth() + offset, 1); end = new Date(base.getFullYear(), base.getMonth() + offset + 1, 0) }
  else if (period === 'custom') {
    const first = new Date(`${customStart}T12:00:00`); const last = new Date(`${customEnd}T12:00:00`)
    const length = Math.max(1, Math.round((last.getTime() - first.getTime()) / 86400000) + 1)
    start = shiftDays(first, length * offset); end = shiftDays(last, length * offset)
  } else {
    const count = period === '7days' ? 7 : period === '30days' ? 30 : 90
    end = shiftDays(base, offset * count); start = shiftDays(end, -(count - 1))
  }
  return { start: toISO(start), end: toISO(end) }
}
function daysBetween(start: string, end: string) { return Math.round((new Date(`${end}T12:00:00`).getTime() - new Date(`${start}T12:00:00`).getTime()) / 86400000) + 1 }

interface PeriodStats { planned: number; completed: number; unplanned: number; skipped: number; pending: number; servings: number; categories: { name: string; count: number }[]; recipes: { name: string; count: number; servings: number }[]; buckets: { label: string; planned: number; completed: number; unplanned: number }[] }
export function summarize(meals: MealPlan[], start: string, end: string): PeriodStats {
  const categoryCounts = new Map<string, number>(); const recipeCounts = new Map<string, { count: number; servings: number }>()
  const plannedMeals = meals.filter((meal) => meal.origin !== 'unplanned')
  let completed = 0; let unplanned = 0; let skipped = 0; let servings = 0
  for (const meal of meals) {
    if (meal.status === 'completed') {
      if (meal.origin === 'unplanned') unplanned += 1; else completed += 1
      for (const recipe of meal.actualItems ?? []) {
        const existing = recipeCounts.get(recipe.recipeName) ?? { count: 0, servings: 0 }
        existing.count += 1; existing.servings += Number(recipe.servings) || 0; recipeCounts.set(recipe.recipeName, existing)
        servings += Number(recipe.servings) || 0
      }
      categoryCounts.set(meal.categoryName, (categoryCounts.get(meal.categoryName) ?? 0) + 1)
    } else if (meal.origin !== 'unplanned' && meal.status === 'skipped') skipped += 1
  }
  const length = daysBetween(start, end); const daily = length <= 14
  const bucketCount = daily ? length : Math.ceil(length / 7)
  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = shiftDays(new Date(`${start}T12:00:00`), daily ? index : index * 7)
    const bucketEnd = daily ? bucketStart : shiftDays(bucketStart, Math.min(6, length - index * 7))
    const matching = meals.filter((meal) => meal.date >= toISO(bucketStart) && meal.date <= toISO(bucketEnd))
    return { label: daily ? new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(bucketStart).replace('.', '') : formatShort(toISO(bucketStart)), planned: matching.filter((meal) => meal.origin !== 'unplanned').length, completed: matching.filter((meal) => meal.origin !== 'unplanned' && meal.status === 'completed').length, unplanned: matching.filter((meal) => meal.origin === 'unplanned' && meal.status === 'completed').length }
  })
  return {
    planned: plannedMeals.length, completed, unplanned, skipped, pending: plannedMeals.filter((meal) => meal.status === 'planned').length, servings,
    categories: Array.from(categoryCounts, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    recipes: Array.from(recipeCounts, ([name, values]) => ({ name, ...values })).sort((a, b) => b.count - a.count).slice(0, 5), buckets
  }
}

function StatCard({ icon: Icon, label, value, hint, tone, change }: { icon: typeof CalendarDays; label: string; value: string; hint: string; tone: string; change?: number }) {
  return <article className="dash-stat-card"><div className="dash-stat-head"><span className={`dash-stat-icon ${tone}`}><Icon size={18} /></span>{change !== undefined && <span className={`dash-change ${change >= 0 ? 'positive' : 'negative'}`}>{change >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(change)}%</span>}</div><div className="dash-stat-value">{value}</div><div className="dash-stat-label">{label}</div><p>{hint}</p></article>
}

export function DashboardPage() {
  const [period, setPeriod] = useState<Period>('week')
  const [periodOffset, setPeriodOffset] = useState(0)
  const [customStart, setCustomStart] = useState(todayISO())
  const [customEnd, setCustomEnd] = useState(todayISO())
  const [compare, setCompare] = useState(false)
  const [data, setData] = useState<DashboardData>({ meals: [], activeShoppingLists: 0, pendingShoppingItems: 0 })
  const [previousData, setPreviousData] = useState<DashboardData>({ meals: [], activeShoppingLists: 0, pendingShoppingItems: 0 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const today = todayISO()
  const range = useMemo(() => getRange(period, new Date(), customStart, customEnd, periodOffset), [period, customStart, customEnd, periodOffset])
  const previousRange = useMemo(() => getRange(period, new Date(), customStart, customEnd, periodOffset - 1), [period, customStart, customEnd, periodOffset])

  useEffect(() => {
    let alive = true; setLoading(true); setLoadError(false)
    Promise.all([dashboardService.load(range.start, range.end), compare ? dashboardService.load(previousRange.start, previousRange.end) : Promise.resolve({ meals: [], activeShoppingLists: 0, pendingShoppingItems: 0 })])
      .then(([current, previous]) => { if (alive) { setData(current); setPreviousData(previous) } })
      .catch(() => { if (alive) setLoadError(true) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [range.start, range.end, previousRange.start, previousRange.end, compare])

  const stats = useMemo(() => summarize(data.meals, range.start, range.end), [data.meals, range.start, range.end])
  const previousStats = useMemo(() => summarize(previousData.meals, previousRange.start, previousRange.end), [previousData.meals, previousRange.start, previousRange.end])
  const todayMeals = data.meals.filter((meal) => meal.date === today).sort((a, b) => a.categoryName.localeCompare(b.categoryName))
  const upcomingMeals = data.meals.filter((meal) => meal.date > today && meal.status === 'planned').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)
  const dueMeals = data.meals.filter((meal) => meal.origin !== 'unplanned' && meal.date <= today && meal.date <= range.end)
  const previousDueMeals = previousData.meals.filter((meal) => meal.origin !== 'unplanned' && meal.date <= today && meal.date <= previousRange.end)
  const adherenceDenominator = dueMeals.length
  const adherence = adherenceDenominator ? Math.round((dueMeals.filter((meal) => meal.status === 'completed').length / adherenceDenominator) * 100) : 0
  const completionRateChange = compare ? (adherence - (previousDueMeals.length ? Math.round(previousDueMeals.filter((meal) => meal.status === 'completed').length / previousDueMeals.length * 100) : 0)) : undefined
  const periodCaption = range.start === range.end ? formatShort(range.start) : `${formatShort(range.start)} – ${formatShort(range.end)}`
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(new Date())
  const dateLabel = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(new Date())
  const chartMax = Math.max(1, ...stats.buckets.flatMap((bucket) => [bucket.planned, bucket.completed, bucket.unplanned]))
  const categoryMax = Math.max(1, ...stats.categories.map((item) => item.count))
  const recipeMax = Math.max(1, ...stats.recipes.map((item) => item.count))

  return <div className="dashboard-page" data-loading={loading}>
    <section className="dashboard-title-row"><div><div className="eyebrow"><span className="eyebrow-line" /> {weekday}, {dateLabel}</div><h1>Seu painel <em>da semana</em></h1><p className="welcome-copy">Planejamento e vida real, juntos em um só lugar.</p></div><Link className="button-primary dashboard-plan-button" to="/planejamento"><CalendarPlus size={16} /> Planejar refeições <ArrowRight size={15} /></Link></section>

    <section className="dash-filter-card" aria-label="Filtros do dashboard"><div className="dash-filter-top"><div><span className="card-tag">VISÃO GERAL</span><h2>{periodCaption}</h2></div><div className="dash-period-nav"><button aria-label="Período anterior" onClick={() => setPeriodOffset((value) => value - 1)}><ChevronLeft size={17} /></button><button aria-label="Voltar para o período atual" onClick={() => { setPeriodOffset(0) }}><CalendarDays size={16} /></button><button aria-label="Próximo período" onClick={() => setPeriodOffset((value) => value + 1)}><ChevronRight size={17} /></button></div></div>
      <div className="dash-filter-bottom"><label className="sr-only" htmlFor="dashboard-period">Período</label><select id="dashboard-period" value={period} onChange={(event) => { setPeriod(event.target.value as Period); setPeriodOffset(0) }}>{Object.entries(periodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{period === 'custom' && <div className="dash-custom-dates"><label>De <input type="date" value={customStart} onChange={(event) => { setCustomStart(event.target.value); if (event.target.value > customEnd) setCustomEnd(event.target.value); setPeriodOffset(0) }} /></label><label>Até <input type="date" value={customEnd} min={customStart} onChange={(event) => { setCustomEnd(event.target.value); setPeriodOffset(0) }} /></label></div>}<label className="dash-compare-toggle"><input type="checkbox" checked={compare} onChange={(event) => setCompare(event.target.checked)} /><span>Comparar com período anterior</span></label></div></section>

    {loadError && <div className="dash-error" role="alert"><CircleHelp size={17} /> Não foi possível carregar os dados agora. Recarregue a página para tentar novamente.</div>}
    {loading && <DashboardLoadingSkeleton />}
    <section className="dash-stats-grid" aria-label="Indicadores do período">
      <StatCard icon={CalendarDays} label="Refeições planejadas" value={loading ? '—' : String(stats.planned)} hint={compare ? `${stats.planned - previousStats.planned >= 0 ? '+' : ''}${stats.planned - previousStats.planned} em relação ao período anterior` : 'Ocorrências no período'} tone="green" change={compare && previousStats.planned ? Math.round((stats.planned - previousStats.planned) / previousStats.planned * 100) : undefined} />
      <StatCard icon={Check} label="Refeições realizadas" value={loading ? '—' : String(stats.completed + stats.unplanned)} hint={`${stats.completed} do plano · ${stats.unplanned} fora do plano`} tone="gold" change={compare && previousStats.completed + previousStats.unplanned ? Math.round(((stats.completed + stats.unplanned) - (previousStats.completed + previousStats.unplanned)) / (previousStats.completed + previousStats.unplanned) * 100) : undefined} />
      <StatCard icon={ListChecks} label="Aderência ao plano" value={loading ? '—' : `${adherence}%`} hint={adherenceDenominator ? `${dueMeals.filter((meal) => meal.status === 'completed').length} de ${adherenceDenominator} refeições vencidas realizadas` : 'Sem refeições vencidas no período'} tone="blue" change={completionRateChange} />
      <StatCard icon={CookingPot} label="Porções registradas" value={loading ? '—' : String(stats.servings)} hint="Soma das porções nas refeições realizadas" tone="orange" change={compare && previousStats.servings ? Math.round((stats.servings - previousStats.servings) / previousStats.servings * 100) : undefined} />
    </section>

    <section className="dash-main-grid">
      <article className="dash-panel dash-chart-panel"><div className="dash-panel-heading"><div><span className="card-tag">RITMO DO PERÍODO</span><h2>Planejadas x realizadas</h2></div><div className="dash-legend"><span><i className="legend-planned" /> Planejadas</span><span><i className="legend-completed" /> Plano realizado</span><span><i className="legend-unplanned" /> Fora do plano</span></div></div>{stats.planned + stats.unplanned === 0 ? <div className="dash-empty"><CalendarPlus size={22} /><span>Ainda não há refeições neste período.</span><Link to="/planejamento">Começar planejamento <ArrowRight size={14} /></Link></div> : <div className="dash-bar-chart" role="img" aria-label="Gráfico de refeições planejadas, realizadas do plano e fora do plano">{stats.buckets.map((bucket, index) => <div className="dash-bar-group" key={`${bucket.label}-${index}`}><div className="dash-bars"><span className="dash-bar planned-bar" style={{ height: `${Math.max(bucket.planned ? 5 : 0, bucket.planned / chartMax * 100)}%` }} title={`${bucket.planned} planejadas`} /><span className="dash-bar completed-bar" style={{ height: `${Math.max(bucket.completed ? 5 : 0, bucket.completed / chartMax * 100)}%` }} title={`${bucket.completed} realizadas do plano`} /><span className="dash-bar unplanned-bar" style={{ height: `${Math.max(bucket.unplanned ? 5 : 0, bucket.unplanned / chartMax * 100)}%` }} title={`${bucket.unplanned} realizadas fora do plano`} /></div><span className="dash-bar-label">{bucket.label}</span></div>)}</div>}</article>
      <article className="dash-panel dash-status-panel"><div className="dash-panel-heading"><div><span className="card-tag">ACOMPANHAMENTO</span><h2>Situação das refeições</h2></div><span className="dash-panel-icon"><Utensils size={18} /></span></div><div className="dash-status-total"><strong>{stats.planned}</strong><span>refeições no período</span></div>{stats.planned ? <><div className="dash-status-track"><span className="done-segment" style={{ width: `${stats.completed / stats.planned * 100}%` }} /><span className="pending-segment" style={{ width: `${stats.pending / stats.planned * 100}%` }} /><span className="skipped-segment" style={{ width: `${stats.skipped / stats.planned * 100}%` }} /></div><div className="dash-status-legend"><span><i className="done-dot" /> Realizadas <b>{stats.completed}</b></span><span><i className="pending-dot" /> Pendentes <b>{stats.pending}</b></span><span><i className="skipped-dot" /> Puladas <b>{stats.skipped}</b></span></div></> : <p className="dash-muted-copy">Adicione refeições ao seu planejamento para acompanhar o andamento.</p>}</article>
    </section>

    <section className="dash-lower-grid">
      <article className="dash-panel"><div className="dash-panel-heading"><div><span className="card-tag">VARIEDADE</span><h2>Realizadas por categoria</h2></div></div>{stats.categories.length ? <div className="dash-rank-list">{stats.categories.map((item) => <div className="dash-rank-row" key={item.name}><span className="rank-name">{item.name}</span><span className="rank-track"><i style={{ width: `${item.count / categoryMax * 100}%` }} /></span><b>{item.count}</b></div>)}</div> : <p className="dash-muted-copy">As categorias aparecerão aqui quando você registrar refeições realizadas.</p>}</article>
      <article className="dash-panel"><div className="dash-panel-heading"><div><span className="card-tag">SUAS FAVORITAS</span><h2>Receitas mais preparadas</h2></div><ChefHat size={18} className="dash-heading-icon" /></div>{stats.recipes.length ? <div className="dash-rank-list">{stats.recipes.map((item, index) => <div className="dash-recipe-row" key={item.name}><span className="recipe-rank">{index + 1}</span><span className="recipe-info"><b>{item.name}</b><i><span style={{ width: `${item.count / recipeMax * 100}%` }} /></i></span><span className="recipe-count"><b>{item.count}×</b><small>{item.servings} porç.</small></span></div>)}</div> : <p className="dash-muted-copy">Quando você marcar refeições como realizadas, suas receitas mais preparadas serão mostradas aqui.</p>}</article>
    </section>

    <section className="dash-context-grid"><article className="dash-panel dash-context-panel"><div className="dash-panel-heading"><div><span className="card-tag">HOJE · {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date()).replace('.', '').toUpperCase()}</span><h2>Refeições de hoje</h2></div><Link to="/planejamento" className="dash-inline-link">Ver semana <ArrowRight size={14} /></Link></div>{todayMeals.length ? <div className="dash-meal-list">{todayMeals.map((meal) => <div className="dash-meal-item" key={meal.id}><span className={`meal-status-indicator ${meal.status}`} /> <div><b>{meal.label || meal.categoryName}</b><small>{meal.items.map((item) => item.recipeName).filter(Boolean).join(', ') || 'Sem receitas adicionadas'}</small></div><span className="meal-state-label">{meal.status === 'completed' ? 'Realizada' : meal.status === 'skipped' ? 'Pulada' : 'Planejada'}</span></div>)}</div> : <div className="dash-context-empty"><span>Nenhuma refeição planejada para hoje.</span><Link to="/planejamento">Adicionar refeição <ArrowRight size={14} /></Link></div>}</article>
      <article className="dash-panel dash-context-panel"><div className="dash-panel-heading"><div><span className="card-tag">A SEGUIR</span><h2>Próximas refeições</h2></div><Clock3 size={18} className="dash-heading-icon" /></div>{upcomingMeals.length ? <div className="dash-meal-list">{upcomingMeals.map((meal) => <div className="dash-meal-item" key={meal.id}><span className="upcoming-date">{formatShort(meal.date)}</span><div><b>{meal.label || meal.categoryName}</b><small>{meal.items.map((item) => item.recipeName).filter(Boolean).join(', ') || 'Sem receitas adicionadas'}</small></div></div>)}</div> : <div className="dash-context-empty"><span>Seu próximo plano aparece aqui.</span><Link to="/planejamento">Planejar semana <ArrowRight size={14} /></Link></div>}</article>
      <article className="dash-panel dash-shopping-card"><div className="shopping-card-icon"><ShoppingBasket size={19} /></div><span className="card-tag">LISTAS ATIVAS · {data.activeShoppingLists}</span><strong>{loading ? '—' : data.pendingShoppingItems}</strong><span className="shopping-count-label">itens para comprar</span><Link to="/compras" className="dash-inline-link">Abrir compras <ArrowRight size={14} /></Link></article></section>

    <footer className="dashboard-footer"><span>Feito para a vida real, uma refeição de cada vez.</span><span className="footer-sprig">✳</span></footer>
  </div>
}
