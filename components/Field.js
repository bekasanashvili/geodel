import { useTranslations } from "next-intl";

// Label + control + error line. `errors` is the list of failed field names from a server action.
export default function Field({ name, label, errors, children, ...props }) {
  const t = useTranslations("errors");
  const bad = errors?.includes(name);
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children ?? <input name={name} className="input" aria-invalid={bad || undefined} {...props} />}
      {bad && <span className="err">{t(name)}</span>}
    </label>
  );
}
