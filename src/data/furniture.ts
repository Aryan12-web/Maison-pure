import assetManifest from './assetManifest'

export interface Furniture {
  id: string
  index: number
  name: string
  subtitle: string
  description: string
  material: string
  finish: string
  designDetail: string
  image: string
  thumbnail: string
  category: 'Seating' | 'Tables' | 'Dining'
}

export const furniture: Furniture[] = [
  {
    id: 'lavender-velvet-sofa',
    index: 1,
    name: 'Plush Lavender Velvet Sofa',
    subtitle: 'A softer centrepiece',
    description: 'A generous silhouette, wrapped in lavender velvet, invites the room to slow down and settle in.',
    material: 'Velvet upholstery with a supportive upholstered frame',
    finish: 'Lavender velvet with softly gathered cushions',
    designDetail: 'Relaxed proportions and considered, sculptural lines',
    image: assetManifest.furniture.lavenderVelvetSofa,
    thumbnail: assetManifest.furniture.lavenderVelvetSofa,
    category: 'Seating',
  },
  {
    id: 'purple-lounge-armchair',
    index: 2,
    name: 'Plush Purple Lounge Armchair',
    subtitle: 'A moment to yourself',
    description: 'A cocooning seat brings an expressive note of colour to quiet corners and long conversations.',
    material: 'Textured upholstery over a cushioned frame',
    finish: 'Rich purple fabric with a softly tailored profile',
    designDetail: 'Deep-set arms and a welcoming, rounded seat',
    image: assetManifest.furniture.purpleLoungeArmchair,
    thumbnail: assetManifest.furniture.purpleLoungeArmchair,
    category: 'Seating',
  },
  {
    id: 'lavender-wave-coffee-table',
    index: 3,
    name: 'Sculptural Lavender Wave Coffee Table',
    subtitle: 'An artful centre',
    description: 'Fluid contours give this low table a quiet presence, balancing sculptural form with everyday ease.',
    material: 'Sculptural formed construction',
    finish: 'Soft lavender surface',
    designDetail: 'A flowing wave profile with a grounded, organic stance',
    image: assetManifest.furniture.lavenderWaveCoffeeTable,
    thumbnail: assetManifest.furniture.lavenderWaveCoffeeTable,
    category: 'Tables',
  },
  {
    id: 'lavender-boucle-lounge-chair',
    index: 4,
    name: 'Sculptural Lavender Bouclé Lounge Chair',
    subtitle: 'Tactility in form',
    description: 'A sculpted frame and tactile bouclé invite a slower kind of comfort, finished in a delicate lavender hue.',
    material: 'Bouclé upholstery over a cushioned frame',
    finish: 'Lavender bouclé with a softly nubby texture',
    designDetail: 'A curved, enveloping profile shaped for repose',
    image: assetManifest.furniture.lavenderBoucleLoungeChair,
    thumbnail: assetManifest.furniture.lavenderBoucleLoungeChair,
    category: 'Seating',
  },
  {
    id: 'oak-pedestal-dining-table',
    index: 5,
    name: 'Modern Ribbed Oak Pedestal Dining Table',
    subtitle: 'Gathered around craft',
    description: 'Warm oak and a ribbed pedestal create a gracious focal point for everyday meals and lingering company.',
    material: 'Oak',
    finish: 'Natural oak grain with a softly refined finish',
    designDetail: 'A fluted pedestal anchors the clean, generous tabletop',
    image: assetManifest.furniture.oakPedestalDiningTable,
    thumbnail: assetManifest.furniture.oakPedestalDiningTable,
    category: 'Dining',
  },
]

export default furniture
