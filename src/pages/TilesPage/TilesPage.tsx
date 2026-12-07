import { useEffect, useRef, useState } from 'react'
import { Alert } from 'react-bootstrap'
import { PriceFilter } from '../../components/PriceFilter/PriceFilter'
import { StageCard } from '../../components/StageCard/StageCard'
import { StagePagination } from '../../components/StagePagination/StagePagination'
import type { LifeCycleStageTile } from '../../modules/lifeCycleStagesApi'
import { deleteLifeCycleStage, loadLifeCycleStages } from '../../modules/lifeCycleStageThunks'
import { applyPrice, selectBusy, setMaxPrice, setPage, setTotalPages, useAppDispatch, useAppSelector } from '../../store'

export default function TilesPage() {
  const dispatch = useAppDispatch()
  const { maxPrice, appliedPrice, page, totalPages } = useAppSelector((state) => state.lifeCycleStages)
  const token = useAppSelector((state) => state.session.token)
  const busy = useAppSelector(selectBusy)
  const [stages, setStages] = useState<LifeCycleStageTile[]>([])
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const content = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const request = dispatch(loadLifeCycleStages())
    let active = true
    request.unwrap().then(({ data, totalPages }) => {
      if (!active) return
      setError('')
      dispatch(setTotalPages(totalPages))
      if (page > Math.max(1, totalPages)) {
        dispatch(setPage(Math.max(1, totalPages)))
        return
      }
      setStages(data)
    })
      .catch((error: unknown) => {
        if (!active) return
        setStages([])
        dispatch(setTotalPages(0))
        setError(String(error))
      })
    return () => { active = false; request.abort() }
  }, [appliedPrice, dispatch, page, refresh, token])

  const remove = async (stage: LifeCycleStageTile) => {
    if (!window.confirm(`Удалить этап «${stage.title}»?`)) return
    setError('')
    try {
      await dispatch(deleteLifeCycleStage(stage.id)).unwrap()
      setRefresh((value) => value + 1)
    } catch (error) {
      setError(String(error))
    }
  }

  const submitPrice = () => {
    dispatch(applyPrice())
    setRefresh((value) => value + 1)
  }

  return (
    <div className="content" ref={content}>
      <h2>Этапы жизненного цикла</h2>
      <PriceFilter value={maxPrice} onChange={(value) => dispatch(setMaxPrice(value))}
        onSubmit={submitPrice} disabled={busy} />
      {error && <Alert variant="danger">{error}</Alert>}
      <StagePagination page={page} totalPages={totalPages} disabled={busy} onChange={(value) => {
        dispatch(setPage(value))
        content.current?.scrollTo(0, 0)
      }} />
      <ul className="tiles">
        {stages.map((stage) => (
          <StageCard key={stage.id} stage={stage} disabled={busy}
            onRemove={token && stage.is_mine === 1 ? () => remove(stage) : undefined} />
        ))}
      </ul>
      {!busy && !error && !stages.length && <p className="feed-notice">Этапы не найдены.</p>}
    </div>
  )
}
