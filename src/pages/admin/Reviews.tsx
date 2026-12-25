import { useMemo, useState } from 'react'
import { Check, Star, Trash2, X } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { formatDate } from '../../lib/format'
import { Badge, Card, Confirm, EmptyState, PageHeader, cx, iconBtnDanger, reviewTone, useToast } from '../../components/Admin/ui'
import type { Review, ReviewStatus } from '../../types'

const tabs: { key: 'all' | ReviewStatus; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
]

const decisionBtn = 'inline-flex items-center gap-1 rounded-none border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none'

export default function Reviews() {
  const reviews = useTable('reviews')
  const { toast } = useToast()
  const [tab, setTab] = useState<'all' | ReviewStatus>('pending')
  const [confirmDelete, setConfirmDelete] = useState<Review | null>(null)

  const counts = useMemo(() => ({
    all: reviews.length,
    pending: reviews.filter((r) => r.status === 'pending').length,
    approved: reviews.filter((r) => r.status === 'approved').length,
    rejected: reviews.filter((r) => r.status === 'rejected').length,
  }), [reviews])

  const shown = useMemo(() => {
    const list = reviews.filter((r) => tab === 'all' || r.status === tab)
    const rank: Record<ReviewStatus, number> = { pending: 0, approved: 1, rejected: 2 }
    return [...list].sort((a, b) => rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt))
  }, [reviews, tab])

  const setStatus = (r: Review, status: ReviewStatus) => {
    db.reviews.setStatus(r.id, status)
    toast(status === 'approved' ? `Review by ${r.customerName} approved.` : `Review by ${r.customerName} rejected.`)
  }

  return (
    <div>
      <PageHeader title="Reviews" subtitle="Moderate customer reviews before they appear on product pages." />

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter reviews by status">
        {tabs.map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}
            className={cx(
              'rounded-none border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none',
              tab === t.key ? 'border-ink bg-ink text-white' : 'border-ink/20 bg-white hover:border-ink hover:bg-ink/5',
            )}>
            {t.label} <span className={tab === t.key ? 'text-white/70' : 'text-ink/40'}>{counts[t.key]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Card>
          <EmptyState icon={<Star size={30} />} title={tab === 'pending' ? 'No reviews waiting' : 'No reviews here'}
            text={tab === 'pending' ? 'New customer reviews will appear here for approval.' : 'Try another tab.'} />
        </Card>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} aria-hidden="true" fill={n <= r.rating ? '#a8802f' : 'none'} color="#a8802f" />)}
                    </div>
                    <Badge tone={reviewTone(r.status)}><span className="capitalize">{r.status}</span></Badge>
                    <span className="text-xs text-ink/45">{formatDate(r.createdAt)}</span>
                  </div>
                  {r.title && <p className="mt-2 font-serif text-lg leading-snug">{r.title}</p>}
                  <p className="mt-1 text-sm text-ink/75">{r.body}</p>
                  <p className="mt-2 text-xs text-ink/50">
                    by <span className="font-medium text-ink/70">{r.customerName}</span> on{' '}
                    <span className="text-ink/70">{r.productName}</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {r.status !== 'approved' && (
                    <button type="button" onClick={() => setStatus(r, 'approved')} className={cx(decisionBtn, 'border-emerald-800/30 text-emerald-900 hover:bg-emerald-50 focus-visible:outline-emerald-800')}><Check size={13} aria-hidden="true" /> Approve</button>
                  )}
                  {r.status !== 'rejected' && (
                    <button type="button" onClick={() => setStatus(r, 'rejected')} className={cx(decisionBtn, 'border-ink/20 hover:border-ink hover:bg-ink/5 focus-visible:outline-ink')}><X size={13} aria-hidden="true" /> Reject</button>
                  )}
                  <button type="button" onClick={() => setConfirmDelete(r)} aria-label={`Delete review by ${r.customerName}`} title="Delete review" className={iconBtnDanger}><Trash2 size={14} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Confirm open={!!confirmDelete} title="Delete review" danger
        message={confirmDelete ? `Delete the review by ${confirmDelete.customerName} on "${confirmDelete.productName}"? This cannot be undone.` : ''}
        onConfirm={() => { if (confirmDelete) { db.reviews.remove(confirmDelete.id); toast('Review deleted.') } }}
        onClose={() => setConfirmDelete(null)} />
    </div>
  )
}
