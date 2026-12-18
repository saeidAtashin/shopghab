"use client";

export default function SkipToContent() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-[5.75rem] focus:z-[200] focus:rounded-xl focus:bg-cyan-400 focus:px-4 focus:py-3 focus:font-bold focus:text-zinc-950 xl:focus:top-[6.75rem]"
      onClick={(event) => {
        const main = document.getElementById("main");
        if (!(main instanceof HTMLElement)) return;
        event.preventDefault();
        main.scrollIntoView({ block: "start" });
        main.focus({ preventScroll: true });
      }}
    >
      رفتن به محتوای اصلی
    </a>
  );
}
