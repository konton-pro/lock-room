const ESUCCESS = 0;
const EBADF = 8;
const ENOSYS = 52;

export class WasiExit extends Error {
  constructor(code) {
    super(`exit ${code}`);
    this.code = code;
  }
}

export const createWasi = ({ args, env, onOutput }) => {
  let memory;
  const view = () => new DataView(memory.buffer);
  const bytes = () => new Uint8Array(memory.buffer);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const encodedArgs = args.map((arg) => encoder.encode(`${arg}\0`));
  const encodedEnv = Object.entries(env).map(([k, v]) => encoder.encode(`${k}=${v}\0`));
  const unsupported = new Set();

  const writeStrings = (list, ptrsPtr, bufPtr) => {
    let offset = bufPtr;
    list.forEach((entry, index) => {
      view().setUint32(ptrsPtr + index * 4, offset, true);
      bytes().set(entry, offset);
      offset += entry.length;
    });
    return ESUCCESS;
  };
  const writeSizes = (list, countPtr, sizePtr) => {
    view().setUint32(countPtr, list.length, true);
    view().setUint32(sizePtr, list.reduce((sum, entry) => sum + entry.length, 0), true);
    return ESUCCESS;
  };

  const implemented = {
    args_sizes_get: (countPtr, sizePtr) => writeSizes(encodedArgs, countPtr, sizePtr),
    args_get: (ptrsPtr, bufPtr) => writeStrings(encodedArgs, ptrsPtr, bufPtr),
    environ_sizes_get: (countPtr, sizePtr) => writeSizes(encodedEnv, countPtr, sizePtr),
    environ_get: (ptrsPtr, bufPtr) => writeStrings(encodedEnv, ptrsPtr, bufPtr),
    fd_write: (fd, iovsPtr, iovsLen, writtenPtr) => {
      if (fd !== 1 && fd !== 2) return EBADF;
      let written = 0;
      for (let i = 0; i < iovsLen; i += 1) {
        const ptr = view().getUint32(iovsPtr + i * 8, true);
        const len = view().getUint32(iovsPtr + i * 8 + 4, true);
        onOutput(decoder.decode(bytes().slice(ptr, ptr + len)));
        written += len;
      }
      view().setUint32(writtenPtr, written, true);
      return ESUCCESS;
    },
    fd_fdstat_get: (fd, ptr) => {
      if (fd > 2) return EBADF;
      bytes().fill(0, ptr, ptr + 24);
      view().setUint8(ptr, 2);
      return ESUCCESS;
    },
    fd_prestat_get: () => EBADF,
    fd_close: () => ESUCCESS,
    random_get: (ptr, len) => {
      for (let offset = 0; offset < len; offset += 65536)
        crypto.getRandomValues(bytes().subarray(ptr + offset, ptr + Math.min(len, offset + 65536)));
      return ESUCCESS;
    },
    clock_time_get: (_id, _precision, ptr) => {
      const nanos = BigInt(Math.round((performance.timeOrigin + performance.now()) * 1e6));
      view().setBigUint64(ptr, nanos, true);
      return ESUCCESS;
    },
    sched_yield: () => ESUCCESS,
    proc_exit: (code) => {
      throw new WasiExit(code);
    },
  };

  const imports = new Proxy(implemented, {
    get: (target, name) =>
      target[name] ??
      (() => {
        unsupported.add(String(name));
        return ENOSYS;
      }),
  });

  return {
    imports,
    unsupported,
    start: (instance) => {
      memory = instance.exports.memory;
      try {
        instance.exports._start();
        return 0;
      } catch (error) {
        if (error instanceof WasiExit) return error.code;
        onOutput(`\n[runner] trapped: ${error.message}\n`);
        return 101;
      }
    },
  };
};
