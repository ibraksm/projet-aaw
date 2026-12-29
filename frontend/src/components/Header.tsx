import { Link } from 'react-router';
import type { User } from '../auth';
import ListingsLink from './ListingsLink';

// infos que Header reçoit de App.tsx
interface HeaderProps {
  user: User | null;
  onLogOut: () => void;
}

export default function Header(props: HeaderProps) {
  const user = props.user;

  let zoneCompte;

  if(user !== null){
    zoneCompte = ( <div className="account-menu">
                    <span>{user.username}</span>
                    <button type="button" className="btn-white" onClick={props.onLogOut}>
                        Se déconnecter
                    </button>
                  </div>
    );   
  }

  else{
    zoneCompte = (
        <Link to="/connexion" className="btn-red">
        Connexion Discord
        </Link>
    );
  }

  return (
    <nav className="navbar">
      <Link to="/">
        <img src="/vinpen/logo_simplifie.svg" alt="VinPen" className="logo" />
      </Link>

      <div className="nav-links">
        <Link to="/">Accueil</Link>
        <ListingsLink />
        {user !== null && <Link to="/modifier">Modifier</Link>}
        {user !== null && user.role === 'ADMIN' && (<Link to="/admin/vendeurs">Vendeurs</Link>)}
        {user !== null && user.role === 'ADMIN' && (<Link to="/admin/annonces">Annonces (admin)</Link>)}
      </div>

      {zoneCompte}
    </nav>
  );
}