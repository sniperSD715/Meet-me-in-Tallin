import './ui/style.css';
import { content } from './content.js';
import { createStage } from './world/stage.js';
import { SceneManager, FALLBACK, SCENES, clearProgress } from './sceneManager.js';
import { createOpening } from './scenes/opening.js';
import { createInvite } from './scenes/invite.js';
import { createComingSoon } from './scenes/comingSoon.js';
import { createAvatars } from './scenes/avatars.js';
import { createBoarding } from './scenes/boarding.js';
import { createFlight } from './scenes/flight.js';
import { createLanding } from './scenes/landing.js';
import { createSquare } from './scenes/square.js';
import { createGlogi } from './scenes/glogi.js';
import { createGingerbread } from './scenes/gingerbread.js';
import { createTree } from './scenes/tree.js';
import { createCarousel } from './scenes/carousel.js';

const stage = createStage(document.getElementById('app'));
const ui = document.getElementById('ui');
if (import.meta.env.DEV) window.__stage = stage; // inspeção em testes

// Para testar: ?reset apaga o progresso; ?scene=invite (ou #invite) pula direto para uma cena.
const params = new URLSearchParams(location.search);
if (params.has('reset')) clearProgress();

const manager = new SceneManager({ stage, ui, content })
  .register('opening', createOpening)
  .register('invite', createInvite)
  .register('boarding', createBoarding)
  .register('flight', createFlight)
  .register('landing', createLanding)
  .register('square', createSquare)
  .register('glogi', createGlogi)
  .register('gingerbread', createGingerbread)
  .register('tree', createTree)
  .register('carousel', createCarousel)
  .register(FALLBACK, createComingSoon)
  .register('avatars', createAvatars); // vitrine de desenvolvimento

const jump = params.get('scene') || decodeURIComponent(location.hash.slice(1));
const DEV_SCENES = ['avatars'];
manager.go(jump && (SCENES.includes(jump) || DEV_SCENES.includes(jump)) ? jump : 'opening');
