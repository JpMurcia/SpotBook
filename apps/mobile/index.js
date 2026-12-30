// Entrada propia: con npm workspaces, `expo` queda en el node_modules de la raíz y
// `node_modules/expo/AppEntry.js` no se puede resolver desde apps/mobile.
import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
