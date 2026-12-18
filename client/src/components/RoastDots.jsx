export function RoastDots({ level }) {
  return (
    <span className="roast-dots" role="img" aria-label={`Roast level ${level} of 5`}>
      {[1, 2, 3, 4, 5].map((dot) => (
        <span key={dot} className={dot <= level ? 'roast-dots__dot roast-dots__dot--on' : 'roast-dots__dot'} />
      ))}
    </span>
  );
}
