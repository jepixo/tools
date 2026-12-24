import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/bungee/400.css';
import '@fontsource/abril-fatface/400.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/micro-5/latin-400.css';
import './ui/fonts.css';
import './ui/ui.css';
import './app/app.css';
import App from './App';
import { I18nProvider } from './i18n';
import './i18n/i18n.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
);
