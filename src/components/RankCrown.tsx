const CROWN_SRC: Record<1 | 2 | 3, string> = {
  1: "/crown-gold.png",
  2: "/crown-silver.png",
  3: "/crown-bronze.png",
};

export default function RankCrown({ place }: { place: 1 | 2 | 3 }) {
  return (
    <span className={`crown-badge crown-badge--${place}`} aria-hidden="true">
      {place === 1 && <span className="crown-rays" />}
      {place !== 3 && <span className="crown-aura" />}
      <span className="crown-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="crown-img"
          src={CROWN_SRC[place]}
          alt=""
          width={587}
          height={490}
          draggable={false}
        />
        <span className="crown-sheen-layer">
          <span className="crown-sheen-bar" />
        </span>
      </span>
      {place === 1 && (
        <>
          <span className="crown-spark crown-spark--a" />
          <span className="crown-spark crown-spark--b" />
          <span className="crown-spark crown-spark--c" />
        </>
      )}
    </span>
  );
}
