import { Button, ButtonGroup } from 'react-bootstrap'

interface Props {
  page: number
  totalPages: number
  disabled: boolean
  onChange: (page: number) => void
}

export function StagePagination({ page, totalPages, disabled, onChange }: Props) {
  if (totalPages <= 1) return null

  return (
    <nav className="stage-pagination" aria-label="Страницы этапов">
      <ButtonGroup aria-label="Назад">
        <Button className="btn-icon" disabled={disabled || page <= 1}
          aria-label="Первая страница" onClick={() => onChange(1)}>«</Button>
        <Button className="btn-icon" disabled={disabled || page <= 1}
          aria-label="Предыдущая страница" onClick={() => onChange(page - 1)}>‹</Button>
      </ButtonGroup>
      <span aria-live="polite">Страница {page} из {totalPages}</span>
      <ButtonGroup aria-label="Вперёд">
        <Button className="btn-icon" disabled={disabled || page >= totalPages}
          aria-label="Следующая страница" onClick={() => onChange(page + 1)}>›</Button>
        <Button className="btn-icon" disabled={disabled || page >= totalPages}
          aria-label="Последняя страница" onClick={() => onChange(totalPages)}>»</Button>
      </ButtonGroup>
    </nav>
  )
}
