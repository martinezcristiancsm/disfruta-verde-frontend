const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// lucide-react-native publica su build ESM con imports profundos a archivos .mjs
// que el resolutor de "package exports" de Metro no encuentra; se desactiva para
// que Metro caiga de vuelta a la entrada "main" (CJS), que sí resuelve bien.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
