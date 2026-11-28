import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "./navbar.css";

const navigationItems = [
  { id: "home", label: "Home", href: "#home" },
  { id: "collection", label: "Collection", href: "#collection" },
  { id: "philosophy", label: "Philosophy", href: "#philosophy" },
  { id: "materials", label: "Materials", href: "#materials" },
  { id: "atelier", label: "Atelier", href: "#atelier" },
  { id: "contact", label: "Contact", href: "#contact" },
] as const;

type NavigationId = (typeof navigationItems)[number]["id"];

function getNavigationId(hash: string): NavigationId | null {
  const id = hash.replace(/^#/, "");
  return navigationItems.find((item) => item.id === id)?.id ?? null;
}

function Navbar() {
  const [activeItem, setActiveItem] = useState<NavigationId>(
    () => getNavigationId(window.location.hash) ?? "home",
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    window.matchMedia("(max-width: 64rem)").matches,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 64rem)");
    const updateViewport = () => setIsMobileViewport(mobileQuery.matches);

    updateViewport();
    mobileQuery.addEventListener("change", updateViewport);
    return () => mobileQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24);

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    const updateActiveFromHash = () => {
      const id = getNavigationId(window.location.hash);
      if (id) setActiveItem(id);
    };

    window.addEventListener("hashchange", updateActiveFromHash);
    return () => window.removeEventListener("hashchange", updateActiveFromHash);
  }, []);

  useEffect(() => {
    const targets = navigationItems
      .map((item) => document.getElementById(item.id))
      .filter((target): target is HTMLElement => target !== null);

    // Section tracking becomes active as later phases add their destination sections.
    if (targets.length < 2 || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        const id = visibleSection?.target.id;
        if (id && getNavigationId(`#${id}`)) setActiveItem(id as NavigationId);
      },
      { rootMargin: "-34% 0px -54% 0px", threshold: [0, 0.2, 0.5] },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const closeAtDesktopWidth = (event: MediaQueryListEvent) => {
      if (event.matches) setIsMobileMenuOpen(false);
    };
    const desktopQuery = window.matchMedia("(min-width: 64.001rem)");

    window.addEventListener("keydown", closeOnEscape);
    desktopQuery.addEventListener("change", closeAtDesktopWidth);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      desktopQuery.removeEventListener("change", closeAtDesktopWidth);
    };
  }, [isMobileMenuOpen]);

  const selectNavigationItem = (id: NavigationId) => {
    setActiveItem(id);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <header className={`navbar${isScrolled ? " navbar--scrolled" : ""}`}>
        <div className="navbar__glass">
          <a
            className="navbar__brand"
            href="#home"
            aria-label="Maison Épure — home"
            onClick={() => selectNavigationItem("home")}
          >
            <img src="/assets/logo/maison-epure-logo.svg" alt="Maison Épure" />
          </a>

          <nav
            className={`navbar__menu${isMobileMenuOpen ? " navbar__menu--open" : ""}`}
            id="primary-navigation"
            aria-label="Primary navigation"
            aria-hidden={isMobileViewport && !isMobileMenuOpen}
            inert={isMobileViewport && !isMobileMenuOpen}
          >
            <ul className="navbar__links">
              {navigationItems.map((item) => (
                <li key={item.id}>
                  <a
                    className={`navbar__link${activeItem === item.id ? " is-active" : ""}`}
                    href={item.href}
                    aria-current={activeItem === item.id ? "location" : undefined}
                    onClick={() => selectNavigationItem(item.id)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            <a
              className="navbar__cta navbar__cta--mobile"
              href="#contact"
              onClick={() => selectNavigationItem("contact")}
            >
              <span>Discover Maison Épure</span>
              <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
            </a>
          </nav>

          <a
            className="navbar__cta navbar__cta--desktop"
            href="#contact"
            onClick={() => selectNavigationItem("contact")}
          >
            <span>Contact us</span>
            <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
          </a>

          <button
            className="navbar__toggle"
            type="button"
            aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="primary-navigation"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            ref={menuButtonRef}
          >
            {isMobileMenuOpen ? (
              <X size={21} strokeWidth={1.7} aria-hidden="true" />
            ) : (
              <Menu size={21} strokeWidth={1.7} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>
      <div className="navbar__offset" aria-hidden="true" />
    </>
  );
}

export default Navbar;
