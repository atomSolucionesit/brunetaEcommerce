/** Lee un campo de texto de un FormData (los archivos se ignoran). */
export const formText = (fd: FormData, key: string): string => {
  const value = fd.get(key);
  return typeof value === 'string' ? value.trim() : '';
};
