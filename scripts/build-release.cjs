const {spawnSync} = require("node:child_process");
const path = require("node:path");
const build = spawnSync(process.execPath,[process.env.npm_execpath, "run", "build"], {
  cwd: path.resolve(__dirname, "../frontend"),
  env:{...process.env, STATIC_SITE:"1", STUDIO_DIST:".release"},
  stdio:"inherit"
});
process.exitCode=build.status??1;
