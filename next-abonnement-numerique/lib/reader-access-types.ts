export type ReaderAccessResult = {
  allowed: boolean;
  reason: string;
  debug: Record<string, unknown>;
};
