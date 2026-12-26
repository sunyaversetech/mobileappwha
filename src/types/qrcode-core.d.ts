// The encoder alone, without qrcode's Node and canvas renderers (the app draws the code with react-native-svg).
declare module 'qrcode/lib/core/qrcode' {
  export { create } from 'qrcode';
}
