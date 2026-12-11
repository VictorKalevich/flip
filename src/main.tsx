import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerUpdates } from './pwa/registerUpdates';
import { App } from './ui/App';
import './ui/theme.css';
import './ui/app.css';

registerUpdates();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
