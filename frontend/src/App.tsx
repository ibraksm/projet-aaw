import Login from './pages/Login';
import 'normalize.css'
import './App.css'
import ListingsLink from './components/ListingsLink';
import { Link, Route, Routes } from 'react-router';
import { useEffect, useState } from 'react';
import { fetchCurrentUser, logOut } from './auth';
import type { User } from './auth';
import AuthCallback from './pages/AuthCallback';
import EditListings from './pages/EditListings';

function App() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Ne pas écraser avec null une connexion terminée entre-temps
    fetchCurrentUser().then((current) => current && setUser(current));
  }, []);

  async function handleLogOut() {
    await logOut();
    setUser(null);
  }

  return (
    <>
      <nav aria-label="Menu principal">
        <h1>Troc et vente entre étudiants</h1>
        <Link to="/">Accueil</Link>
        <ListingsLink />
        {user && <Link to="/modifier">Modifier</Link>}
        {user ? (
          <div className="account-menu">
            <span>{user.username}</span>
            <button onClick={handleLogOut}>Se déconnecter</button>
          </div>
        ) : (
          <Link to="/connexion">Connexion</Link>
        )}
      </nav>
      <Routes>
        <Route path="/connexion" element={<Login user={user} />} />
        <Route path="/modifier" element={<EditListings key={user?.id} />} />
        <Route path="/auth/callback" element={<AuthCallback onLogin={setUser} />} />
      </Routes>
    </>
  )
}

export default App
