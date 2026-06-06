const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const supabaseCjsEntry = require.resolve('@supabase/supabase-js/dist/index.cjs');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@supabase/supabase-js') {
    return {
      type: 'sourceFile',
      filePath: supabaseCjsEntry,
    };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
