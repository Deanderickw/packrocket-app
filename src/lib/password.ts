// One password rule everywhere (the server checks the same thing).
export const PASSWORD_CHECKS: { label: string; ok: (p: string) => boolean }[] = [
  { label: 'At least 8 characters', ok: (p) => p.length >= 8 },
  { label: 'A letter', ok: (p) => /[A-Za-z]/.test(p) },
  { label: 'A number', ok: (p) => /\d/.test(p) },
];
export const passwordOk = (p: string) => p.length <= 72 && PASSWORD_CHECKS.every((c) => c.ok(p));
