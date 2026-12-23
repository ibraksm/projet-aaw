import discord_logo from '../assets/Discord-Logo-White.svg';
import { logIn } from '../auth';

export default function LoginButton() {
  return (
    <>
      <button className="login-button" onClick={logIn}>
        <span>Se connecter avec</span>
        <img src={discord_logo} alt="Discord" className='discord-logo'/>
      </button>
    </>
  )
}
