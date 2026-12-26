import { encodeSweep } from './gif.mjs';

self.onmessage = ({data}) => {
  const bytes = encodeSweep(data.a, data.b, data.w, data.h, value => self.postMessage(value));
  self.postMessage(bytes, [bytes.buffer]);
};
