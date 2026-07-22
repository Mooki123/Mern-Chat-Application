/**
 * AuthImagePattern
 *
 * Decorative right-hand panel shown on the Login and SignUp pages on large
 * screens (`hidden lg:flex`). It renders an animated 3×3 grid of squares as a
 * visual accent, alongside a customizable title and subtitle passed in as props.
 *
 * The alternating `animate-pulse` on even-indexed squares (i % 2 === 0) creates
 * a subtle staggered breathing effect without requiring JavaScript timers.
 * Purely presentational — no state or store access.
 */

const AuthImagePattern = ({ title, subtitle }) => {
  return (
    <div className="hidden lg:flex items-center justify-center bg-base-200 p-12">
      <div className="max-w-md text-center">
        {/* 3×3 decorative grid; even squares pulse to create a visual rhythm */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[...Array(9)].map((_, i) => (
            <div
              key={i}
              className={`aspect-square rounded-2xl bg-primary/10 ${
                i % 2 === 0 ? "animate-pulse" : ""
              }`}
            />
          ))}
        </div>
        <h2 className="text-2xl font-bold mb-4">{title}</h2>
        <p className="text-base-content/60">{subtitle}</p>
      </div>
    </div>
  );
};

export default AuthImagePattern;
