/**
 * Looping illustration of SecondLook Guard on Android: a WhatsApp notification
 * arrives, then SecondLook's warning appears over it. Pure CSS, no JavaScript.
 */
export function PhoneDemo() {
  const loop = "7s cubic-bezier(0.2, 0.8, 0.2, 1) infinite";
  return (
    <div className="relative mx-auto w-[280px]" data-decorative role="img" aria-label="Phone showing a WhatsApp scam message and SecondLook's warning notification on top of it">
      <div className="absolute -inset-10 -z-10 rounded-full bg-[url('/patterns/medallion.svg')] bg-contain bg-center bg-no-repeat opacity-70 motion-safe:animate-[slow-spin_80s_linear_infinite]" aria-hidden="true" />
      <div className="rounded-[2.6rem] border-[10px] border-ink bg-ink shadow-[12px_14px_0_rgb(15_31_27/0.25)]">
        <div className="relative h-[540px] overflow-hidden rounded-[1.9rem] bg-[#e9e2d4]">
          {/* status bar */}
          <div className="flex items-center justify-between px-5 pt-3 font-mono text-[10px] text-ink/70">
            <span>9:41</span>
            <span className="h-4 w-16 rounded-full bg-ink" />
            <span>5G ▮▮▮</span>
          </div>

          {/* chat backdrop */}
          <div className="mt-6 space-y-3 px-4">
            <div className="w-[70%] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[11px] shadow-sm">Hi beta, did you eat?</div>
            <div className="ml-auto w-[60%] rounded-lg rounded-tr-none bg-[#d8f3c8] px-3 py-2 text-[11px] shadow-sm">Yes Amma, call you tonight</div>
            <div className="w-[55%] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[11px] shadow-sm">OK 👍</div>
          </div>

          {/* incoming notification */}
          <div className="absolute inset-x-3 top-10 rounded-2xl bg-white/95 p-3 shadow-lg" style={{ animation: `notif-in ${loop}` }}>
            <div className="flex items-center gap-2 text-[10px] text-ink/60">
              <span className="grid h-4 w-4 place-items-center rounded-full bg-[#25d366] text-[8px] text-white">✆</span>
              WhatsApp · +91 91234 56780 · now
            </div>
            <p className="mt-1.5 text-[11.5px] leading-snug">
              Your electricity will be disconnected <b>tonight</b>. Update bill now: <span className="text-[#1a5fb4] underline">tgspdcl-bill.top/pay</span>
            </p>
          </div>

          {/* SecondLook warning */}
          <div className="absolute inset-x-3 top-[150px] rounded-2xl border-2 border-danger bg-[#fffdf8] p-4 shadow-xl" style={{ animation: `guard-in ${loop}` }}>
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 40 40" className="h-6 w-6" aria-hidden="true">
                <path d="M20 2.5 L35 8 V19 C35 28.5 28.5 34.8 20 37.5 C11.5 34.8 5 28.5 5 19 V8 Z" fill="#0f1f1b" />
                <circle cx="20" cy="19.5" r="4" fill="#e3ad45" />
              </svg>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-danger">SecondLook · scam 91/100</span>
            </div>
            <p className="mt-2 font-display text-[17px] font-semibold leading-tight text-danger">Fake electricity disconnection</p>
            <ul className="mt-2 space-y-1 text-[11px] leading-snug text-ink/80">
              <li>• Website created 4 days ago</li>
              <li>• Uses “TGSPDCL” but isn’t the real board</li>
              <li>• Sent from a number not in your contacts</li>
            </ul>
            <div className="mt-3 flex gap-2 text-[11px] font-semibold">
              <span className="rounded-full bg-ink px-3 py-1.5 text-brass-2">Why it’s a scam</span>
              <span className="rounded-full border border-ink/30 px-3 py-1.5">Block sender</span>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-4 mx-auto h-1 w-24 rounded-full bg-ink/40" />
        </div>
      </div>
    </div>
  );
}
