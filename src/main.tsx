import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import { ProfilePage } from './profile/ProfilePage';
import './profile/profile.css';

createRoot(document.getElementById('root')!).render(<ProfilePage />);
