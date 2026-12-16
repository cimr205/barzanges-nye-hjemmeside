// Almindelig GET-formular: virker uden JavaScript og lander på /find?plate=...
export function PlateForm({ defaultValue = "", size = "lg" }: { defaultValue?: string; size?: "lg" | "md" }) {
  const big = size === "lg";
  return (
    <form action="/find" method="get" className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
      <label className="plate flex-1">
        <span className="plate-eu" aria-hidden>
          <span className="text-[0.55rem] text-yellow-300">★★★</span>DK
        </span>
        <span className="sr-only">Nummerplade</span>
        <input
          name="plate"
          defaultValue={defaultValue}
          placeholder="AB 12 345"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={10}
          required
          className={big ? "px-4 py-3 text-3xl" : "px-3 py-2 text-xl"}
        />
      </label>
      <button
        type="submit"
        className={`rounded-lg bg-accent font-semibold text-accent-ink transition hover:brightness-110 ${big ? "px-7 py-4 text-lg" : "px-5 py-3"}`}
      >
        Find olie
      </button>
    </form>
  );
}
