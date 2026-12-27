import React, { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../api";

export default function BookSearchBar({
  initialValue = "",
  placeholder = "Cari judul buku, penulis, atau ISBN...",
  buttonText = "Cari",
  onSearch,
}) {
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionError, setSuggestionError] = useState("");

  useEffect(() => setValue(initialValue), [initialValue]);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setSuggestionError("");
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      api
        .get("/books/autocomplete", { params: { q: query } })
        .then(({ data }) => {
          if (active) {
            setSuggestions(data);
            setSuggestionError("");
          }
        })
        .catch(() => {
          if (active) {
            setSuggestions([]);
            setSuggestionError("Saran pencarian sedang tidak tersedia.");
          }
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [value]);

  function submit(event) {
    event.preventDefault();
    setSuggestions([]);
    onSearch(value.trim());
  }

  function choose(title) {
    setValue(title);
    setSuggestions([]);
    onSearch(title);
  }

  return (
    <div className="relative w-full">
      <form onSubmit={submit} className="flex w-full items-center gap-2 rounded-input border border-outline-strong bg-surface-subtle p-2 focus-within:border-secondary">
        <Search className="ml-2 h-5 w-5 shrink-0 text-on-surface-variant" />
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setSuggestions([]);
          }}
          placeholder={placeholder}
          aria-label="Cari buku"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          className="min-w-0 flex-1 bg-transparent px-1 py-2 font-body text-body-md text-on-surface outline-none placeholder:text-on-surface-variant"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-secondary"
        >
          <span className="hidden sm:inline">{buttonText}</span>
          <Search className="h-4 w-4 sm:hidden" />
        </button>
      </form>
      {suggestions.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-card border border-outline bg-surface py-1 shadow-lg" role="listbox">
          {suggestions.map((title) => (
            <li key={title}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(title)}
                className="w-full px-4 py-2.5 text-left font-body text-body-md text-on-surface hover:bg-surface-subtle"
                role="option"
              >
                {title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {suggestionError && (
        <p className="mt-1 font-body text-body-sm text-danger" role="status">{suggestionError}</p>
      )}
    </div>
  );
}
