import { Link, NavLink, Outlet } from 'react-router-dom';
import { GraduationCap, Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
export function AppLayout() { const { user, theme, setTheme } = useApp(); return <div className="app-shell">
  <header className="global-nav"><Link className="brand" to="/about"><span><GraduationCap size={20}/></span>HTE <small>ASSISTANT</small></Link>
  <nav>{user && <><NavLink to="/chat">Chat</NavLink><NavLink to="/profile">Profile</NavLink></>}<NavLink to="/about">About us</NavLink></nav>
  <div className="nav-actions"><button className="theme-switch" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button>{!user && <><Link className="text-link" to="/login">Log in</Link><Link className="nav-cta" to="/register">Get started</Link></>}</div></header>
  <Outlet />
</div>; }
