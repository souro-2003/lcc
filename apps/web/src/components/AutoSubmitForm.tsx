"use client";

// A GET form that applies its filters as soon as a dropdown or date changes.
// Typing in the search box applies on Enter or the Apply button.
export default function AutoSubmitForm({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <form
      className={className}
      onSubmit={(e) => {
        // Leave empty filters out of the address, so it stays short and easy to share
        const fields = Array.from(e.currentTarget.elements) as HTMLInputElement[];
        const empty = fields.filter((el) => el.name && (el.value === "" || el.value === "all"));
        empty.forEach((el) => (el.disabled = true));
        setTimeout(() => empty.forEach((el) => (el.disabled = false)), 0);
      }}
      onChange={(e) => {
        const t = e.target as HTMLElement;
        if (t.tagName === "SELECT" || (t as HTMLInputElement).type === "date") (e.currentTarget as HTMLFormElement).requestSubmit();
      }}
    >
      {children}
    </form>
  );
}
