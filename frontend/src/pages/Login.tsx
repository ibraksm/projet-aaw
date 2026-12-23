import { Link } from 'react-router';
import type { User } from '../auth';
import LoginButton from '../components/LoginButton';

export default function Login({ user }: { user: User | null }) {
  return (
    <main>
      <h2>Connexion</h2>
      {user ? (
        <p>Connecté avec le compte {user.username}. <Link to="/modifier">Mes annonces</Link></p>
      ) : (
        <>
          <p>Connectez votre compte Discord pour gérer vos annonces.</p>
          <LoginButton />
        </>
      )}
    </main>
  );
}
