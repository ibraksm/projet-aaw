import { Link } from 'react-router';

export default function Footer() {
  return (
    <footer className="footer">
        <Link to="/">
            <img src="/vinpen/logo_simplifie.svg" alt="VinPen" className="footer-logo" />
        </Link>

        <div className="footer-links">
            <Link to="/">Accueil</Link>
            <Link to="/listings">Annonces</Link>
            <Link to="/modifier">Modifier</Link>
        </div>

        <p className="footer-copy">© 2026 VinPen · La marketplace étudiante</p>
    </footer>
  );
}