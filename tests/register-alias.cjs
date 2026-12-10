const Module = require("node:module");
const path = require("node:path");

const originalResolve = Module._resolveFilename;
const outSrc = path.join(process.cwd(), ".test-out", "src");

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    const mapped = path.join(outSrc, request.slice(2));
    return originalResolve.call(this, mapped, parent, isMain, options);
  }
  return originalResolve.call(this, request, parent, isMain, options);
};
