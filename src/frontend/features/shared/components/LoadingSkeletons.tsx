interface SkeletonProps { className?: string }

function Skeleton({ className = '' }: SkeletonProps) {
  return <span className={`loading-skeleton ${className}`} aria-hidden="true" />
}

export function DashboardLoadingSkeleton() {
  return <div className="dashboard-loading-skeleton" role="status" aria-label="Carregando dashboard" aria-busy="true">
    <div className="loading-stats-grid">{Array.from({ length: 4 }, (_, index) => <div className="loading-stat-card" key={index}><Skeleton className="sk-icon" /><Skeleton className="sk-line sk-stat-value" /><Skeleton className="sk-line sk-stat-label" /><Skeleton className="sk-line sk-stat-copy" /></div>)}</div>
    <div className="loading-panels"><div className="loading-panel"><Skeleton className="sk-line sk-panel-title" /><Skeleton className="sk-chart" /></div><div className="loading-panel"><Skeleton className="sk-line sk-panel-title" /><Skeleton className="sk-line sk-row" /><Skeleton className="sk-line sk-row" /><Skeleton className="sk-line sk-row" /></div></div>
    <span className="sr-only">Carregando dados do painel…</span>
  </div>
}

export function PageLoadingSkeleton() {
  return <div className="loading-page" role="status" aria-busy="true"><Skeleton className="sk-line sk-eyebrow" /><Skeleton className="sk-line sk-title" /><Skeleton className="sk-line sk-copy" /><div className="loading-panel loading-page-panel"><Skeleton className="sk-line sk-panel-title" /><Skeleton className="sk-line sk-row" /><Skeleton className="sk-line sk-row" /><Skeleton className="sk-line sk-row" /></div><span className="sr-only">Carregando página…</span></div>
}

export function RecipeCardSkeleton() {
  return <article className="recipe-card-skeleton" aria-hidden="true"><Skeleton className="sk-recipe-image" /><div><Skeleton className="sk-line sk-recipe-title" /><Skeleton className="sk-line sk-recipe-meta" /><Skeleton className="sk-line sk-recipe-copy" /></div></article>
}

export function ListItemSkeleton() {
  return <div className="list-item-skeleton" aria-hidden="true"><Skeleton className="sk-list-icon" /><div><Skeleton className="sk-line sk-list-title" /><Skeleton className="sk-line sk-list-subtitle" /></div><Skeleton className="sk-list-action" /></div>
}
