// Bundled fonts for 3D labels (drei <Text>). Without an explicit font, troika downloads one from a CDN
// at runtime, which breaks the 3D pages when the network is slow or offline.
import { configureTextBuilder } from 'troika-three-text';
import latin from '@fontsource/inter/files/inter-latin-500-normal.woff?url';
import greek from '@fontsource/inter/files/inter-greek-500-normal.woff?url';

// Characters missing from the label font (Greek letters such as τ) resolve from this local default
// instead of the CDN. Must run before the first label is built, so it runs when this module loads.
configureTextBuilder({ defaultFontURL: greek });

export const sceneFont = latin;
