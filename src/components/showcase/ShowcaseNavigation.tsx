import type { Furniture } from '../../data/furniture'

interface ShowcaseNavigationProps {
  items: readonly Furniture[]
  activeIndex: number
}

function ShowcaseNavigation({ items, activeIndex }: ShowcaseNavigationProps) {
  return (
    <ol className="furniture-showcase__indicators" aria-label="Furniture collection progress">
      {items.map((item, index) => (
        <li key={item.id}>
          <span
            className={`furniture-showcase__indicator${index === activeIndex ? ' is-active' : ''}`}
            aria-current={index === activeIndex ? 'step' : undefined}
            aria-label={`${item.name}${index === activeIndex ? ', current item' : ''}`}
          >
            <span className="furniture-showcase__indicator-number" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="furniture-showcase__indicator-name" aria-hidden="true">{item.name}</span>
            <span className="furniture-showcase__indicator-line" aria-hidden="true" />
          </span>
        </li>
      ))}
    </ol>
  )
}

export default ShowcaseNavigation
