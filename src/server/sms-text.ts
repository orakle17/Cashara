/** The sign-in text. Short, plain, and warns against sharing the code. */
export function signInText(code: string): string {
  if (!/^\d{4,10}$/.test(code)) throw new RangeError("Not a valid code");
  return `Your Cashara code is ${code}. It expires in 10 minutes. Never share it with anyone, even if they say they're from Cashara.`;
}
