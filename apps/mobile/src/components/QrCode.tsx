import QRCode from 'react-native-qrcode-svg';

interface QrCodeProps {
  value: string;
  size?: number;
}

export function QrCode({ value, size = 200 }: QrCodeProps) {
  return <QRCode value={value} size={size} />;
}
