const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const library = path.resolve(__dirname, '..');
const config = getDefaultConfig(__dirname);

// The app runs the library's source, so a change in `../src` shows at once.
config.watchFolders = [path.join(library, 'src')];
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === '@eduardoregisorrico/mobile-ui') {
    return { type: 'sourceFile', filePath: path.join(library, 'src/index.ts') };
  }
  // What the library imports comes from this app, as in any app that installs it. The library's own `node_modules`
  // would be a second React.
  const fromLibrary = context.originModulePath.startsWith(path.join(library, 'src'));
  if (fromLibrary && !name.startsWith('.')) {
    return context.resolveRequest({ ...context, originModulePath: path.join(__dirname, 'package.json') }, name, platform);
  }
  return context.resolveRequest(context, name, platform);
};

module.exports = config;
