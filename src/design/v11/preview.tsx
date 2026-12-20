import React from 'react';
import { createRoot } from 'react-dom/client';
import { FoundationPreview } from './FoundationPreview';
import './fonts.css';
import './tokens.css';
import './foundation.css';

const params = new URLSearchParams(window.location.search);
const language = params.get('lang');
const theme = params.get('theme');
const container = document.getElementById('eq-v11-preview');
if (!container) throw new Error('P0 preview root missing');
createRoot(container).render(<React.StrictMode><FoundationPreview
  initialLanguage={language === 'kk' || language === 'en' ? language : 'ru'}
  initialTheme={theme === 'dark' ? 'dark' : 'light'}
/></React.StrictMode>);
