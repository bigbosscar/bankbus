export type ClassValue = string | number | null | undefined | false;

/** Нөхцөлт class нэгтгэх энгийн туслах. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
