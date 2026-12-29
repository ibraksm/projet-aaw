import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import type { Listing } from '../listings';

export default function Home() {
    
    const [listings, setListings] = useState<Listing[]>([]);

    useEffect(() => {
        async function chargerAnnonces() {
            try {
                const res = await fetch('/api/annonces?status=Disponible');
                if (res.ok) {
                const data = await res.json();
                setListings(data.slice(0, 3));
                }
            } 
            catch {
                setListings([]);
            }
        }   
        chargerAnnonces();
    }, []);

    let contenuAnnonces;
    if (listings.length === 0) {
        contenuAnnonces = <p>Aucune annonce disponible pour le moment.</p>;
    } 
    else {
        contenuAnnonces = (
            <div className="cards">
                {listings.map((item) => (
                <Link to={`/listings/${item.id}`} key={item.id} className="card">
                    <h3>{item.title}</h3>
                    <p>{item.price} € - {item.condition}</p>
                </Link>
                ))}
            </div>
        );
    }

    return (
        <main className="home">
            
        <section className="banner">
            <div>
            <h1>Achète, vends, échange entre étudiants</h1>
            <p>La marketplace de ta promo pour tes manuels, ton matériel et tes meubles.</p>

            <div className="banner-actions">
                <Link to="/listings" className="btn-red">
                    Explorer les annonces →
                </Link>
                <Link to="/modifier" className="btn-white">
                    + Publier une annonce
                </Link>
            </div>
            </div>

            <div className="banner-image" />
        </section>

        <section className="home-section">
            <div className="section-head">
            <h2>Parcourir par catégorie</h2>
            <Link to="/listings" className="section-link">
                Voir toutes les annonces →
            </Link>
            </div>

            <div className="cards">
            <Link to="/listings?category=Livre" className="card">
                <h3>Livres et manuels</h3>
                <p>Manuels de cours, annales, romans</p>
            </Link>

            <Link to="/listings?category=Meuble" className="card">
                <h3>Meubles</h3>
                <p>Bureaux, chaises, lampes, rangements</p>
            </Link>

            <Link to="/listings?category=Technologie" className="card">
                <h3>Technologie</h3>
                <p>Ordinateurs, casques, calculatrices</p>
            </Link>
            </div>
        </section>

        <section className="home-section">
            <div className="section-head">
            <h2>Quelques annonces à la une</h2>
            <Link to="/listings" className="section-link">
                Voir tout →
            </Link>
            </div>

            {contenuAnnonces}
        </section>
        </main>
    );
}