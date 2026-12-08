import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

// A reusable select-style dropdown. Renders as a pill button with a dropdown
// menu that fades in, matching the theme dropdown's styling.
export default function SelectDropdown({
  value,
  onChange,
  options,
  renderValue,
  renderOption,
  label,
  title,
  disabled,
  className,
  buttonClassName,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = options.find((opt) => opt.value === value) || options[0];

  return (
    <div
      ref={ref}
      className={`select-dropdown ${open ? "open" : ""} ${className || ""}`}
      style={{ position: "relative", display: "inline-block" }}
    >
      <button
        type="button"
        className={`select-dropdown-trigger ${buttonClassName || ""} ${open ? "active" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={title || label}
      >
        <span className="select-dropdown-value">
          {renderValue ? renderValue(selected) : selected?.label}
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>

      {open && (
        <div className="select-dropdown-menu" role="listbox">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              className={`select-dropdown-item ${opt.value === value ? "active" : ""}`}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              {renderOption ? renderOption(opt) : opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}