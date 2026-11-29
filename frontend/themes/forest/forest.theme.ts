// The forest theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in forest.settings.json and the generated forest.settings.ts;
// change them with `astryx experimental theme editor set forest ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {forestSettings} from './forest.settings';

export const forestTheme = defineTheme({
  extends: forestSettings,
  name: 'forest',
});
