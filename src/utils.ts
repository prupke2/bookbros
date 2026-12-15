export const isLocalHost = () =>
  window.location.hostname.includes('localhost') ||
  window.location.hostname.includes('127.0.0.1');

export const coerceToString = (data: string | string[] | undefined | null): string => {
  if (!data) return '';
  return typeof data === 'string' ? data : data.join(', ');
};

export const twoDecimalDigits = (num: number | string): string => {
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  if (!Number.isFinite(parsed)) return '0.00';
  return (Math.round(parsed * 100) / 100).toFixed(2);
};

export const truncateString = (value: string | null | undefined, maxLength: number): string =>
  value ? value.substring(0, maxLength) : '';
