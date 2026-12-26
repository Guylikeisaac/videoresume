import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import { ProfilePage } from './profile/ProfilePage';
import { ayush } from './profile/ayush';
import { kushagra } from './profile/kushagra';
import { setOwner } from './video-resume';
import './profile/profile.css';

const slug = location.pathname.split('/')[1];
const person = [ayush, kushagra].find((p) => p.slug === slug) ?? kushagra;
setOwner(person.slug);
document.title = `${person.name} on SyncUp`;

createRoot(document.getElementById('root')!).render(<ProfilePage person={person} />);
