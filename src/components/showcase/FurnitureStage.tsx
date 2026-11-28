import type { PointerEventHandler, Ref } from 'react'
import type { Furniture } from '../../data/furniture'

interface FurnitureStageProps {
  items: readonly Furniture[]
  activeIndex: number
  stageRef: Ref<HTMLDivElement>
  onPointerDown: PointerEventHandler<HTMLDivElement>
  onPointerUp: PointerEventHandler<HTMLDivElement>
  onPointerCancel: PointerEventHandler<HTMLDivElement>
  onKeyboardNavigate: (direction: -1 | 1) => void
}

function FurnitureStage({ items, activeIndex, stageRef, onPointerDown, onPointerUp, onPointerCancel, onKeyboardNavigate }: FurnitureStageProps) {
  return (
    <div
      className="furniture-showcase__stage"
      ref={stageRef}
      role="group"
      aria-label="Featured furniture image. Drag or swipe horizontally, or focus and use the left and right arrow keys to change the featured piece."
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        onKeyboardNavigate(event.key === 'ArrowLeft' ? -1 : 1)
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <div className="furniture-showcase__stage-glow" aria-hidden="true" />
      {items.map((item, index) => (
        <img
          key={item.id}
          className={`furniture-showcase__image${index === activeIndex ? ' is-active' : ''}`}
          src={item.image}
          alt={index === activeIndex ? item.name : ''}
          aria-hidden={index !== activeIndex}
          draggable={false}
          loading="eager"
          decoding="async"
        />
      ))}
      <span className="furniture-showcase__stage-index" aria-hidden="true">
        {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
      </span>
    </div>
  )
}

export default FurnitureStage
