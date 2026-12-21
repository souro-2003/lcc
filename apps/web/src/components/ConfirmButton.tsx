"use client";

// A submit button that asks "Are you sure?" first
export default function ConfirmButton({ message, className, children, form }: { message: string; className?: string; children: React.ReactNode; form?: string }) {
  return (
    <button
      type="submit"
      form={form}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
