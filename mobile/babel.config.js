// babel-preset-expo (SDK 57) já injeta o plugin do react-native-worklets
// (necessário ao react-native-reanimated v4, peer do keyboard-controller)
// quando o pacote está instalado. Mantemos a config mínima e explícita.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
