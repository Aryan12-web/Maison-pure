import ArchitecturalBackground from './components/background/ArchitecturalBackground'
import HeroSection from './components/hero/HeroSection'
import Navbar from './components/layout/Navbar'
import MaterialsSection from './components/materials/MaterialsSection'
import AtelierSection from './components/atelier/AtelierSection'
import PhilosophySection from './components/philosophy/PhilosophySection'
import FurnitureShowcase from './components/showcase/FurnitureShowcase'
import ContactSection from './components/contact/ContactSection'
import Footer from './components/layout/Footer'

function App() {
  return (
    <>
      <ArchitecturalBackground />
      <Navbar />
      <main id="home">
        <HeroSection />
        <FurnitureShowcase />
        <PhilosophySection />
        <MaterialsSection />
        <AtelierSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  )
}

export default App
