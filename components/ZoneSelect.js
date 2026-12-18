export default function ZoneSelect({ zones, name, defaultValue, placeholder, ...props }) {
  const initial = "value" in props ? {} : { defaultValue: defaultValue ?? "" };
  return (
    <select name={name} {...initial} className="input" {...props}>
      <option value="" disabled>
        {placeholder}
      </option>
      {zones.map((z) => (
        <option key={z.id} value={z.id}>
          {z.name}
        </option>
      ))}
    </select>
  );
}
