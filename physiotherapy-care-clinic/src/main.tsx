import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexProvider } from 'convex/react';
import '@fontsource/marcellus/400.css';
import '@fontsource-variable/sora';
import App from './App';
import { convexClient } from './lib/convex';
import './styles.css';

const app = <App />;

createRoot(document.getElementById('root')!).render(
  <StrictMode>{convexClient ? <ConvexProvider client={convexClient}>{app}</ConvexProvider> : app}</StrictMode>,
);
