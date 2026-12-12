export function articleWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
