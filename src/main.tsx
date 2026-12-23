import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/bungee/400.css';
import '@fontsource/abril-fatface/400.css';
import '@fontsource/jetbrains-mono/400.css';
import './ui/fonts.css';
import './ui/ui.css';
import './app/app.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
