// Temporary vector approximation: original BookWorm brand asset has not been supplied.
export function BrandLogo({ markOnly = false }: { markOnly?: boolean }) {
  return (
    <div className="brand" aria-label="BookWorm Library">
      <svg viewBox="0 0 64 55" aria-hidden="true">
        <g fill="currentColor" transform="rotate(-22 32 28)">
          <ellipse cx="31" cy="27" rx="12" ry="9" />
          <ellipse cx="17" cy="16" rx="7" ry="4" />
          <ellipse cx="34" cy="10" rx="6" ry="4" />
          <ellipse cx="47" cy="19" rx="5" ry="7" />
          <ellipse cx="47" cy="34" rx="6" ry="4" />
          <ellipse cx="30" cy="43" rx="7" ry="4" />
          <ellipse cx="15" cy="35" rx="5" ry="6" />
          <circle cx="8" cy="23" r="3" />
          <circle cx="47" cy="8" r="3" />
          <circle cx="56" cy="28" r="3" />
          <circle cx="42" cy="46" r="2.5" />
          <circle cx="19" cy="46" r="2.5" />
        </g>
      </svg>
      {!markOnly && (
        <>
          <span>BookWorm</span>
          <small>LIBRARY</small>
        </>
      )}
    </div>
  );
}
