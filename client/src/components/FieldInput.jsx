// An input for a detail with a fixed format. It accepts only the characters that
// belong, explains what is wrong, and stops the form being saved with a wrong
// entry. A value saved earlier is pointed out but left alone until it is edited.
import { useState, useEffect, useRef } from "react";
import { RULES, fieldError } from "../lib/fields";

export default function FieldInput({ kind, value, onChange, onBlur, className = "input", ...rest }) {
  const rule = RULES[kind];
  const ref = useRef(null);
  const [edited, setEdited] = useState(false);
  const [left, setLeft] = useState(false);
  const error = fieldError(kind, value);

  // The browser refuses to submit a form holding a field with a message set
  useEffect(() => {
    ref.current?.setCustomValidity(edited ? error : "");
  }, [edited, error]);

  const show = error && (left || !edited);
  const hintId = rest.id ? `${rest.id}-hint` : undefined;

  return (
    <>
      <input
        ref={ref}
        {...rule.attrs}
        {...rest}
        value={value ?? ""}
        onChange={(e) => {
          setEdited(true);
          onChange(rule.clean(e.target.value));
        }}
        onBlur={(e) => {
          setLeft(true);
          onBlur?.(e);
        }}
        aria-invalid={show ? true : undefined}
        aria-describedby={show ? hintId : undefined}
        className={`${className} ${show ? "!border-red-400 !text-red-700" : ""}`}
      />
      {show && <span id={hintId} role="alert" className="mt-1 block text-xs font-medium text-red-700">{error}</span>}
    </>
  );
}
