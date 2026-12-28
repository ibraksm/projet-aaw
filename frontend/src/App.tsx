import Login from './pages/Login';
import 'normalize.css'
import './App.css'
import { Route, Routes } from 'react-router';
import Listings from './pages/Listings';
import ListingDetail from './pages/ListingDetail';
import { useEffect, useState } from 'react';
import { fetchCurrentUser, logOut } from './auth';
import type { User } from './auth';
import AuthCallback from './pages/AuthCallback';
import EditListings from './pages/EditListings';
import SellerSuspensions from './pages/SellerSuspensions';
import AdminListings from './pages/AdminListings';

import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';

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
      <Header user={user} onLogOut={handleLogOut} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/connexion" element={<Login user={user} />} />
        <Route path="/listings" element={<Listings />} />
        <Route path="/listings/:id" element={<ListingDetail />} />
        <Route path="/admin/vendeurs" element={user?.role === "ADMIN"
          ? <SellerSuspensions key={user.id} />
          : <main><p>Cette page est réservée aux administrateurs.</p></main>} />
        <Route path="/admin/annonces" element={user?.role === "ADMIN"
          ? <AdminListings key={user.id} />
          : <main><p>Cette page est réservée aux administrateurs.</p></main>} />
        <Route path="/modifier" element={<EditListings key={user?.id} />} />
        <Route path="/auth/callback" element={<AuthCallback onLogin={setUser} />} />
      </Routes>
      <Footer/>
    </>
  )
}

export default App
