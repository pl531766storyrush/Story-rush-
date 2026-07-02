import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {transform} from 'esbuild';

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'transform-expo-av',
        async transform(code, id) {
          if (id.includes('node_modules/expo-av/build/Video.js') || id.includes('node_modules/expo-av/build/Video.web.js')) {
            const result = await transform(code, {
              loader: 'jsx',
              target: 'es2022',
            });
            return {
              code: result.code,
              map: null,
            };
          }
        },
      },
      react({
        include: /\.(js|jsx|ts|tsx)$/,
      }),
      tailwindcss()
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        'react-native-web/Libraries/Utilities/codegenNativeComponent': path.resolve(__dirname, 'src/lib/mockCodegen.ts'),
        'react-native/Libraries/Utilities/codegenNativeComponent': path.resolve(__dirname, 'src/lib/mockCodegen.ts'),
        'react-native': path.resolve(__dirname, 'src/lib/react-native-web-wrapper.ts'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
