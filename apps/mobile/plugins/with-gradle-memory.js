/**
 * More memory for the Gradle daemon: R8 minifying the release build ran out of its default
 * 2 GB heap on GitHub's runner (java.lang.OutOfMemoryError in R8, v1.2.4). The runner has 16 GB.
 */
const { withGradleProperties } = require("expo/config-plugins");

const JVM_ARGS = "-Xmx6g -XX:MaxMetaspaceSize=1g -Dfile.encoding=UTF-8";

module.exports = function withGradleMemory(config) {
  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const existing = props.find((p) => p.type === "property" && p.key === "org.gradle.jvmargs");
    if (existing) existing.value = JVM_ARGS;
    else props.push({ type: "property", key: "org.gradle.jvmargs", value: JVM_ARGS });
    return cfg;
  });
};
