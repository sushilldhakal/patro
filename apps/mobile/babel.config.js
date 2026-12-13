module.exports = function (api) {
  api.cache(true);
  // Set by metro.config.js for Expo Go: the plugin must match the Worklets JS it serves from .expo-go/.
  const goWorklets = process.env.VP_EXPO_GO_WORKLETS;
  return {
    presets: [
      ["babel-preset-expo", goWorklets ? { jsxImportSource: "nativewind", worklets: false, reanimated: false } : { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    // Reanimated 4 compiles worklets in react-native-worklets; its own plugin entry only forwards here.
    // Must stay last in the list.
    plugins: [goWorklets ?? "react-native-worklets/plugin"],
  };
};
