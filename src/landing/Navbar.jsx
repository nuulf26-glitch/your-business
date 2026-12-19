import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { subscribeAppUser } from "../services/customBackendSession";
import "./landing.css";

const navigationLinks = [
  { label: "How It Works", href: "#how-it-works" },
  { label: "Builder", href: "#website-builder" },
  { label: "Analytics", href: "#analytics" },
  { label: "Design preview", href: "#ai-design" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath === location.pathname;
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    return subscribeAppUser((currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 20);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  function scrollToSection(sectionId) {
    setMenuPath(null);

    if (location.pathname !== "/") {
      navigate("/");

      setTimeout(() => {
        const section = document.querySelector(sectionId);

        if (section) {
          section.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 150);

      return;
    }

    const section = document.querySelector(sectionId);

    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }

  function goHome() {
    setMenuPath(null);

    if (location.pathname === "/") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    navigate("/");
  }

  return (
    <header
      className={`landing-navbar ${
        scrolled ? "landing-navbar-scrolled" : ""
      }`}
    >
      <div className="landing-container navbar-inner">
        <button
          type="button"
          className="navbar-logo"
          onClick={goHome}
          aria-label="Go to homepage"
        >
          CYB
        </button>

        <nav
          className={`navbar-links ${
            menuOpen ? "navbar-links-open" : ""
          }`}
        >
          {navigationLinks.map((link) => (
            <button
              type="button"
              key={link.label}
              onClick={() => scrollToSection(link.href)}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="navbar-actions">
          <Link
            className="navbar-login-link"
            to={user ? "/dashboard" : "/login"}
            aria-busy={!authReady}
          >
            {!authReady ? "Checking…" : user ? "Dashboard" : "Log in"}
          </Link>

          <button
            type="button"
            className="navbar-signup-button"
            onClick={() => navigate(user ? "/dashboard" : "/try")}
          >
            {user ? "Open dashboard" : "Try it free"}
          </button>

          <button
            type="button"
            className={`navbar-menu-button ${
              menuOpen ? "navbar-menu-button-open" : ""
            }`}
            onClick={() => setMenuPath(menuOpen ? null : location.pathname)}
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
          >
            <span></span>
            <span></span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
