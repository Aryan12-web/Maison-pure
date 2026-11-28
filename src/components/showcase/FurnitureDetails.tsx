import type { Furniture } from '../../data/furniture'

interface FurnitureDetailsProps {
  item: Furniture
}

function FurnitureDetails({ item }: FurnitureDetailsProps) {
  return (
    <article className="furniture-showcase__details" key={item.id} aria-live="polite" aria-atomic="true">
      <div className="furniture-showcase__detail-heading">
        <div>
          <p className="furniture-showcase__eyebrow label">
            <span>{item.category}</span>
            <span aria-hidden="true">/</span>
            <span>Pi{'\u00E8'}ce {String(item.index).padStart(2, '0')}</span>
          </p>
          <p className="furniture-showcase__subtitle">{item.subtitle}</p>
          <h2 className="furniture-showcase__title">{item.name}</h2>
        </div>
        <img className="furniture-showcase__thumbnail" src={item.thumbnail} alt="" aria-hidden="true" />
      </div>
      <p className="furniture-showcase__description">{item.description}</p>

      <dl className="furniture-showcase__specs">
        <div>
          <dt>Material</dt>
          <dd>{item.material}</dd>
        </div>
        <div>
          <dt>Finish</dt>
          <dd>{item.finish}</dd>
        </div>
        <div>
          <dt>Design detail</dt>
          <dd>{item.designDetail}</dd>
        </div>
      </dl>
    </article>
  )
}

export default FurnitureDetails
