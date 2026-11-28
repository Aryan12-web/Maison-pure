// Vite serves files in public/ from the site root.
const assetManifest = {
  references: {
    ecommerceWebsite: "/assets/references/E-commerce website.jpeg",
    furnitureCollection: "/assets/references/Lavender Modern Furniture Collection ҭ.png",
    brandBoards: {
      maisonEleve: "/assets/references/Maison Élève_French Luxury Styleboard.png",
      maisonEpure: "/assets/references/Maison Épure_Elegant Purple Brand Board.png",
    },
  },
  furniture: {
    oakPedestalDiningTable: "/assets/furniture/Modern Ribbed Oak Pedestal Dining Table.png",
    lavenderVelvetSofa: "/assets/furniture/Plush Lavender Velvet Sofa with Pillows-1.png",
    purpleLoungeArmchair: "/assets/furniture/Plush Purple Lounge Armchair-2.png",
    lavenderBoucleLoungeChair: "/assets/furniture/Sculptural Lavender Bouclé Lounge Chair-4.png",
    lavenderWaveCoffeeTable: "/assets/furniture/Sculptural Lavender Wave Coffee Table-3.png",
  },
  materials: {
    velvet: "/assets/materials/Screenshot 2026-11-25 144905.png",
    boucle: "/assets/materials/Screenshot 2026-11-25 144939.png",
    naturalOak: "/assets/materials/Screenshot 2026-11-25 145007.png",
  },
  atelierStudio: "/assets/atelier/Atlier.png",
  logo: "/assets/logo/maison-epure-logo.svg",
  icons: {
    navigation: "/assets/icons/navigation-icons.svg",
  },
} as const;

export default assetManifest;
