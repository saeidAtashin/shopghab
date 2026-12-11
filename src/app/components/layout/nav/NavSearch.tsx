"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  onNavigate?: () => void;
  placeholder?: string;
};

export default function NavSearch({
  className,
  onNavigate,
  placeholder = "جستجوی طرح‌ها",
}: Props) {
  const router = useRouter();
  const inputId = useId();
  const [value, setValue] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const q = value.trim();

    onNavigate?.();

    router.push(q ? `/designs?q=${encodeURIComponent(q)}` : "/designs");
  }

  return (
    <form role="search" onSubmit={submit} className={cn("min-w-0", className)}>
      <label htmlFor={inputId} className="sr-only">
        جستجوی طرح‌ها
      </label>

      <div className="group relative">
        <Search
          className="pointer-events-none absolute start-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#8792AA] transition-colors group-focus-within:text-[#BDB7FF]"
          aria-hidden="true"
        />

        <input
          id={inputId}
          type="search"
          dir="rtl"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-xl border border-white/[0.09] bg-[#10192B]/85 ps-11 pe-4 text-[13px] font-medium text-[#F4F5FA] outline-none transition-all duration-200 placeholder:text-[#8792AA] hover:border-white/[0.16] hover:bg-[#121D32] focus:border-[#766BFF]/70 focus:bg-[#111B30] focus:ring-2 focus:ring-[#5145FF]/15"
        />
      </div>
    </form>
  );
}
