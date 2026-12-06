import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { SoundProvider } from './context/SoundContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { GameProvider } from './context/GameContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SoundProvider>
        <ToastProvider>
          <GameProvider>
            <App />
          </GameProvider>
        </ToastProvider>
      </SoundProvider>
    </BrowserRouter>
  </StrictMode>,
);
