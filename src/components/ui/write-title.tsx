import { Children } from "react";

/** A page title that writes itself in, letter by letter (about 0.7 s). Screen readers get the whole title at once. */
export function WriteTitle({ children }: { children: React.ReactNode }) {
  const text = Children.toArray(children).join("");
  const letters = [...text];
  const step = Math.min(26, 700 / letters.length);
  return (
    <h1 id="onb-title" className="write-title">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{letters.map((letter, index) => <span key={index} style={{ animationDelay: `${Math.round(index * step)}ms` }}>{letter}</span>)}</span>
    </h1>
  );
}
