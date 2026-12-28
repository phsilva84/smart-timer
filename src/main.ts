import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './styles.css';
import { AudioEngine } from './audio/engine';
import { loadSettings, saveSettings } from './platform/storage';
import { ScreenWakeLock } from './platform/wakeLock';
import { Setup } from './ui/setup';
import { Stage } from './ui/stage';

const settings = loadSettings();
const audio = new AudioEngine();

const setup = new Setup({
  settings,
  audio,
  onChange: () => saveSettings(settings),
  onStart: () => {
    setup.hide();
    void stage.open();
  },
});
const stage = new Stage({
  settings,
  audio,
  wakeLock: new ScreenWakeLock(),
  onExit: () => setup.show(),
});
