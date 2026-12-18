"use client";

import { useFormStatus } from "react-dom";

// Disables itself while its form's server action runs, so a double tap cannot submit twice.
// `confirm`: text for a native confirmation before irreversible actions.
export default function SubmitButton({ children, className = "btn", confirm, ...props }) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      className={className}
      disabled={pending || props.disabled}
      aria-busy={pending || undefined}
      onClick={confirm ? (e) => !window.confirm(confirm) && e.preventDefault() : undefined}
    >
      {pending ? <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
      {children}
    </button>
  );
}
