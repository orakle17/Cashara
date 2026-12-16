/** A plain-language problem message at the top of a form. */
export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-[18px] bg-peach px-4 py-3 text-[15px] leading-snug font-semibold text-[#5a2a10]"
    >
      {message}
    </p>
  );
}
